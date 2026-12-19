import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { ProjectModel } from "@/models/Project";
import {
  deleteProjectForUser,
  getProjectForUser,
  updateProjectForUser,
} from "@/services/project.service";

vi.mock("@/lib/db", () => ({
  connectToDatabase: vi.fn().mockResolvedValue({}),
}));

describe("project.service tenant isolation", () => {
  const userA = "507f1f77bcf86cd799439011";
  const userB = "507f1f77bcf86cd799439022";
  const projectBId = "507f1f77bcf86cd799439099";

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("scopes getProjectForUser by both _id and userId so Customer A cannot read Customer B", async () => {
    const findOneSpy = vi.spyOn(ProjectModel, "findOne").mockResolvedValue(null);

    await expect(getProjectForUser(userA, projectBId)).rejects.toThrow(AppError);
    expect(findOneSpy).toHaveBeenCalledWith({
      _id: projectBId,
      userId: userA,
    });
  });

  it("scopes updateProjectForUser by both _id and userId so Customer A cannot update Customer B", async () => {
    const updateSpy = vi
      .spyOn(ProjectModel, "findOneAndUpdate")
      .mockResolvedValue(null);

    await expect(
      updateProjectForUser(userA, projectBId, { name: "Hijacked" })
    ).rejects.toThrow(AppError);
    expect(updateSpy).toHaveBeenCalledWith(
      { _id: projectBId, userId: userA },
      expect.any(Object),
      { returnDocument: "after" }
    );
  });

  it("scopes deleteProjectForUser by both _id and userId so Customer A cannot delete Customer B", async () => {
    const deleteSpy = vi
      .spyOn(ProjectModel, "findOneAndDelete")
      .mockResolvedValue(null);

    await expect(deleteProjectForUser(userA, projectBId)).rejects.toThrow(AppError);
    expect(deleteSpy).toHaveBeenCalledWith({
      _id: projectBId,
      userId: userA,
    });

    expect(userA).not.toBe(userB);
  });
});
