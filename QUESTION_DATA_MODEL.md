# QUESTION DATA MODEL

Each course has a bankId. Each question has an id, family, parent, version, origin, status, options and events. Generated records include knowledgeId and source references. Published versions are referenced by exact ID in collections.

studios/{owner} stores body, split and revision. Under staff/{key}, body contains JSON with course, field and r. Ordered manifest_{bankId} arrays reference separate questions, papers, sheets, collections, resources, bankJobs, templates and imports. Only changed documents are written. Missing manifest entries stop hydration.

Back up existing workspaces. Deploy the matching rules and client together. On first load the browser assigns missing IDs and maps legacy approved items to Published without retroactive validation. An owner or editor must save before viewers can read the split snapshot. Restore from backup if migration fails. Above 450 changed documents a save fails and requires a separate staged migration. No composite index is needed for the current full collection read.
