import crypto from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";
import { getCreditPackById } from "@/lib/plans";
import { PaymentOrderModel } from "@/models/PaymentOrder";
import { UserModel } from "@/models/User";
import { grantPurchasedCredits } from "@/services/wallet.service";

function generateOrderId(): string {
  const ts = Date.now().toString();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `NB${ts}${rand}`;
}

function getGatewayConfig(): { paymentUrl: string; apiSecret: string; appUrl: string } {
  const env = getServerEnv();
  if (!env.PAYMENT_URL || !env.PAYMENT_API_SCT) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Payment gateway is not configured.",
      503
    );
  }
  return {
    paymentUrl: env.PAYMENT_URL.replace(/\/+$/, ""),
    apiSecret: env.PAYMENT_API_SCT,
    appUrl: env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, ""),
  };
}

export async function createCreditPackOrder(userId: string, packId: string) {
  await connectToDatabase();

  const pack = getCreditPackById(packId);
  if (!pack) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid credit pack selected.", 400);
  }

  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  const { paymentUrl, apiSecret, appUrl } = getGatewayConfig();
  const orderId = generateOrderId();

  const formData = new URLSearchParams();
  formData.append("customer_mobile", user.phone || user.email);
  formData.append("user_token", apiSecret);
  formData.append("amount", pack.priceInr.toString());
  formData.append("order_id", orderId);
  formData.append("redirect_url", `${appUrl}/dashboard/billing?orderId=${orderId}`);
  formData.append("webhook_url", `${appUrl}/api/webhooks/payment`);
  formData.append("remark1", `notifybuff-${userId}`);
  formData.append("remark2", `credits-${pack.id}`);

  const response = await fetch(`${paymentUrl}/api/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
  });

  const data = (await response.json()) as {
    status?: boolean;
    message?: string;
    result?: { payment_url?: string };
  };

  if (!data?.status || !data?.result?.payment_url) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      data?.message || "Unable to create payment order with gateway.",
      502
    );
  }

  await PaymentOrderModel.create({
    orderId,
    userId: user._id,
    packId: pack.id,
    amountInr: pack.priceInr,
    creditsToGrant: pack.credits,
    status: "pending",
  });

  return {
    orderId,
    paymentUrl: data.result.payment_url,
    pack,
  };
}

async function queryGatewayOrderStatus(orderId: string) {
  const { paymentUrl, apiSecret } = getGatewayConfig();
  const formData = new URLSearchParams();
  formData.append("user_token", apiSecret);
  formData.append("order_id", orderId);

  const response = await fetch(`${paymentUrl}/api/check-order-status`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
  });

  const data = (await response.json()) as {
    status?: boolean;
    result?: { txnStatus?: string; amount?: string | number };
  };

  const gatewayStatus = data?.result?.txnStatus;
  const isSuccess =
    data?.status === true ||
    gatewayStatus === "COMPLETED" ||
    gatewayStatus === "SUCCESS";
  const isFailed =
    gatewayStatus === "FAILED" ||
    gatewayStatus === "FAILURE" ||
    gatewayStatus === "TXN_FAILURE";

  return {
    isSuccess,
    isFailed,
    gatewayStatus: gatewayStatus || (data?.status ? "SUCCESS" : "PENDING"),
    verifiedAmount: Number(data?.result?.amount || 0),
  };
}

export async function checkAndFinalizeOrderForUser(userId: string, orderId: string) {
  await connectToDatabase();

  const order = await PaymentOrderModel.findOne({ orderId, userId });
  if (!order) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Payment order not found.", 404);
  }

  if (order.status === "success") {
    return {
      status: "success" as const,
      orderId: order.orderId,
      creditsGranted: order.creditsToGrant,
      amountInr: order.amountInr,
    };
  }

  const gateway = await queryGatewayOrderStatus(orderId);

  if (gateway.isSuccess) {
    if (gateway.verifiedAmount !== order.amountInr) {
      throw new AppError(
        ErrorCodes.CONFLICT,
        "Payment amount mismatch detected. Contact support.",
        409
      );
    }

    const locked = await PaymentOrderModel.findOneAndUpdate(
      { _id: order._id, status: { $ne: "success" } },
      {
        $set: {
          status: "success",
          gatewayStatus: gateway.gatewayStatus,
          verifiedAmountInr: gateway.verifiedAmount,
        },
      },
      { returnDocument: "after" }
    );

    if (locked) {
      await grantPurchasedCredits({
        userId: order.userId.toString(),
        credits: order.creditsToGrant,
        orderId: order.orderId,
        description: `Purchased ${order.creditsToGrant.toLocaleString("en-IN")} credits (₹${order.amountInr})`,
      });
    }

    return {
      status: "success" as const,
      orderId: order.orderId,
      creditsGranted: order.creditsToGrant,
      amountInr: order.amountInr,
    };
  }

  if (gateway.isFailed && order.status === "pending") {
    await PaymentOrderModel.updateOne(
      { _id: order._id, status: "pending" },
      { $set: { status: "failed", gatewayStatus: gateway.gatewayStatus } }
    );
    return {
      status: "failed" as const,
      orderId: order.orderId,
      creditsGranted: 0,
      amountInr: order.amountInr,
    };
  }

  return {
    status: "pending" as const,
    orderId: order.orderId,
    creditsGranted: 0,
    amountInr: order.amountInr,
  };
}

export async function processPaymentWebhook(input: {
  orderId: string;
  webhookSecret?: string | null;
}) {
  const { PAYMENT_WEBHOOK_SECRET } = getServerEnv();
  if (PAYMENT_WEBHOOK_SECRET && input.webhookSecret !== PAYMENT_WEBHOOK_SECRET) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Invalid webhook secret.", 401);
  }

  if (!/^[A-Z0-9]+$/i.test(input.orderId)) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid order ID format.", 400);
  }

  await connectToDatabase();
  const order = await PaymentOrderModel.findOne({ orderId: input.orderId });
  if (!order) {
    return { processed: false, status: "ignored" as const };
  }

  if (order.status === "success") {
    return { processed: true, status: "already_processed" as const };
  }

  const gateway = await queryGatewayOrderStatus(order.orderId);
  if (!gateway.isSuccess) {
    if (gateway.isFailed && order.status === "pending") {
      await PaymentOrderModel.updateOne(
        { _id: order._id, status: "pending" },
        { $set: { status: "failed", gatewayStatus: gateway.gatewayStatus } }
      );
    }
    return { processed: false, status: "not_completed" as const };
  }

  if (gateway.verifiedAmount !== order.amountInr) {
    throw new AppError(ErrorCodes.CONFLICT, "Verified amount mismatch.", 409);
  }

  const locked = await PaymentOrderModel.findOneAndUpdate(
    { _id: order._id, status: { $ne: "success" } },
    {
      $set: {
        status: "success",
        gatewayStatus: gateway.gatewayStatus,
        verifiedAmountInr: gateway.verifiedAmount,
      },
    },
    { returnDocument: "after" }
  );

  if (locked) {
    await grantPurchasedCredits({
      userId: order.userId.toString(),
      credits: order.creditsToGrant,
      orderId: order.orderId,
      description: `Purchased ${order.creditsToGrant.toLocaleString("en-IN")} credits (₹${order.amountInr})`,
    });
  }

  return { processed: true, status: "credited" as const };
}
