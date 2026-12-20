# ERP COE INTEGRATION

Moderation → ERP manifest downloads academic-studio.exam.v1 for a locked exam. The handoff includes exam and course identifiers, code, date, marks, version, digest, ordered question IDs by set and pair comparisons. It omits keys. See exam/contracts.d.ts. Treat this as staff metadata.

No external ERP is contacted. An integration should authenticate the institution, check the digest, deduplicate on exam ID and version and log acceptance before importing. No gradebook, attendance or result feeds have been configured.
