import crypto from "node:crypto";
import dns from "node:dns/promises";
import { generateVAPIDKeys } from "web-push";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { PLAN_CATALOG } from "@/lib/plans";
import { normalizeDomain, objectIdSchema } from "@/lib/validation";
import { ProjectModel, type IProject, type IntegrationFramework } from "@/models/Project";
import type { VerificationMethod } from "@/types";

function hashSecret(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function generatePublicProjectId(): string {
  return `nb_${crypto.randomBytes(8).toString("hex")}`;
}

function generateRawSecretKey(): string {
  return `nbsk_${crypto.randomBytes(24).toString("hex")}`;
}

function generateVerificationToken(): string {
  return `notifybuff-verify=${crypto.randomBytes(16).toString("hex")}`;
}

export interface ProjectDto {
  id: string;
  name: string;
  domain: string;
  publicProjectId: string;
  verificationStatus: string;
  verificationMethod: string;
  framework: IntegrationFramework;
  verifiedAt?: string;
  hasVapidKeys: boolean;
  vapidPublicKey?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

function toProjectDto(project: IProject): ProjectDto {
  return {
    id: project._id.toString(),
    name: project.name,
    domain: project.domain,
    publicProjectId: project.publicProjectId,
    verificationStatus: project.verification.status,
    verificationMethod: project.verification.method,
    framework: project.onboarding?.framework ?? "nextjs",
    verifiedAt: project.verification.verifiedAt?.toISOString(),
    hasVapidKeys: Boolean(project.vapid?.publicKey),
    vapidPublicKey: project.vapid?.publicKey,
    status: project.status,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export async function listProjectsForUser(userId: string): Promise<ProjectDto[]> {
  await connectToDatabase();
  const projects = await ProjectModel.find({ userId })
    .sort({ createdAt: -1 })
    .exec();
  return projects.map(toProjectDto);
}

export async function createProjectForUser(
  userId: string,
  input: {
    name: string;
    domain: string;
    verificationMethod?: VerificationMethod;
    framework?: IntegrationFramework;
  }
): Promise<{
  project: ProjectDto;
  secretKeyOnce: string;
  verificationTokenOnce: string;
}> {
  await connectToDatabase();

  const existingCount = await ProjectModel.countDocuments({ userId });
  if (existingCount >= PLAN_CATALOG.free.maxWebsites) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      `You have reached the limit of ${PLAN_CATALOG.free.maxWebsites} websites for your account.`,
      403
    );
  }

  const normalizedDomain = normalizeDomain(input.domain, {
    allowLocalhost: process.env.NODE_ENV !== "production",
  });

  const duplicate = await ProjectModel.findOne({
    userId,
    domain: normalizedDomain,
  }).lean();
  if (duplicate) {
    throw new AppError(
      ErrorCodes.CONFLICT,
      "You have already added this domain.",
      409
    );
  }

  const rawSecretKey = generateRawSecretKey();
  const rawVerificationToken = generateVerificationToken();
  const vapidKeys = generateVAPIDKeys();

  const project = await ProjectModel.create({
    userId,
    name: input.name.trim(),
    domain: normalizedDomain,
    publicProjectId: generatePublicProjectId(),
    secretKeyHash: hashSecret(rawSecretKey),
    verification: {
      status: "pending",
      method: input.verificationMethod ?? "dns",
      tokenHash: hashSecret(rawVerificationToken),
      encryptedToken: encryptSecret(rawVerificationToken),
    },
    vapid: {
      publicKey: vapidKeys.publicKey,
      encryptedPrivateKey: encryptSecret(vapidKeys.privateKey),
    },
    onboarding: {
      framework: input.framework ?? "nextjs",
      currentStep: input.framework ? 3 : 1,
      completedSteps: input.framework ? [1, 2] : [],
      testNotificationsUsed: 0,
    },
    status: "active",
  });

  return {
    project: toProjectDto(project),
    secretKeyOnce: rawSecretKey,
    verificationTokenOnce: rawVerificationToken,
  };
}

export async function getProjectForUser(
  userId: string,
  projectId: string
): Promise<ProjectDto> {
  const parsedId = objectIdSchema.safeParse(projectId);
  if (!parsedId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  await connectToDatabase();
  const project = await ProjectModel.findOne({
    _id: parsedId.data,
    userId,
  });

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  return toProjectDto(project);
}

export async function getProjectSetupConfig(
  userId: string,
  projectId: string
): Promise<{
  project: ProjectDto;
  verificationToken: string;
}> {
  const parsedId = objectIdSchema.safeParse(projectId);
  if (!parsedId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  await connectToDatabase();
  const project = await ProjectModel.findOne({
    _id: parsedId.data,
    userId,
  }).select("+verification.encryptedToken +vapid.encryptedPrivateKey");

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  let verificationToken: string;
  if (project.verification.encryptedToken) {
    verificationToken = decryptSecret(project.verification.encryptedToken);
  } else {
    verificationToken = generateVerificationToken();
    project.verification.tokenHash = hashSecret(verificationToken);
    project.verification.encryptedToken = encryptSecret(verificationToken);
  }

  if (!project.vapid?.publicKey || !project.vapid?.encryptedPrivateKey) {
    const vapidKeys = generateVAPIDKeys();
    project.vapid = {
      publicKey: vapidKeys.publicKey,
      encryptedPrivateKey: encryptSecret(vapidKeys.privateKey),
    };
  }

  await project.save();

  return {
    project: toProjectDto(project),
    verificationToken,
  };
}

export async function verifyProjectDomain(
  userId: string,
  projectId: string,
  methodOverride?: VerificationMethod
): Promise<{
  verified: boolean;
  method: VerificationMethod;
  project: ProjectDto;
  reason?: string;
}> {
  const parsedId = objectIdSchema.safeParse(projectId);
  if (!parsedId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  await connectToDatabase();
  const project = await ProjectModel.findOne({
    _id: parsedId.data,
    userId,
  }).select("+verification.tokenHash +verification.encryptedToken");

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  const method = methodOverride ?? project.verification.method;
  const expectedToken = project.verification.encryptedToken
    ? decryptSecret(project.verification.encryptedToken)
    : null;

  if (!expectedToken) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Verification token missing. Open setup to regenerate.",
      400
    );
  }

  let verified = false;
  let reason: string | undefined;

  if (project.domain === "localhost" && process.env.NODE_ENV !== "production") {
    verified = true;
  } else if (method === "dns") {
    try {
      const records = await dns.resolveTxt(project.domain);
      const flattened = records.flat().map((entry) => entry.trim());
      verified = flattened.includes(expectedToken);
      if (!verified) {
        reason = `TXT record "${expectedToken}" not found on ${project.domain}.`;
      }
    } catch {
      reason = `Unable to resolve DNS TXT records for ${project.domain}.`;
    }
  } else {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://${project.domain}/.well-known/notifybuff-verify.txt`,
        { signal: controller.signal, cache: "no-store" }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const text = (await res.text()).trim();
        verified = text === expectedToken;
        if (!verified) {
          reason = "Verification file content does not match the expected token.";
        }
      } else {
        reason = `Verification file returned HTTP ${res.status}.`;
      }
    } catch {
      reason = `Could not fetch https://${project.domain}/.well-known/notifybuff-verify.txt.`;
    }
  }

  project.verification.method = method;
  if (verified) {
    project.verification.status = "verified";
    project.verification.verifiedAt = new Date();
  } else {
    project.verification.status = "failed";
  }

  await project.save();

  return {
    verified,
    method,
    project: toProjectDto(project),
    reason,
  };
}

export async function updateProjectForUser(
  userId: string,
  projectId: string,
  updates: {
    name?: string;
    status?: "active" | "paused";
  }
): Promise<ProjectDto> {
  const parsedId = objectIdSchema.safeParse(projectId);
  if (!parsedId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  await connectToDatabase();
  const project = await ProjectModel.findOneAndUpdate(
    { _id: parsedId.data, userId },
    {
      $set: {
        ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
        ...(updates.status !== undefined ? { status: updates.status } : {}),
      },
    },
    { returnDocument: "after" }
  );

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  return toProjectDto(project);
}

export async function deleteProjectForUser(
  userId: string,
  projectId: string
): Promise<void> {
  const parsedId = objectIdSchema.safeParse(projectId);
  if (!parsedId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  await connectToDatabase();
  const deleted = await ProjectModel.findOneAndDelete({
    _id: parsedId.data,
    userId,
  });

  if (!deleted) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
}
