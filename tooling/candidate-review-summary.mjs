import { distributionApprovalStatement } from "./release-readiness.mjs";

/** A review prompt is only useful after all candidate proofs and the full inventory have passed. */
export function candidateReviewSummary(report) {
  if (report?.version !== "2.0.0" || report.channel !== "stable" || report.status !== "blocked" ||
      report.inventory?.archiveCount !== 21 || !/^[a-f0-9]{64}$/.test(report.inventory.manifestSha256) ||
      report.library?.status !== "passed" || !Array.isArray(report.blockers) ||
      report.blockers.length !== 1 || report.blockers[0] !== "owner distribution review is pending") return "";
  return [
    "### Owner review pending",
    "Review the 21 archives in `release-candidate-v2.0.0` from this run. If you approve, post this exact comment on the candidate pull request as @mikevocalz.",
    "", "~~~", distributionApprovalStatement(report.version, report.inventory.manifestSha256), "~~~", "",
  ].join("\n");
}
