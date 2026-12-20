# EXAMINATION SECURITY

Under studios/{owner}, staff records retain the assessment content. examSeals/{examId_version} is created by the owner in the locking batch. It stores an approved snapshot and digest. Client updates and deletes are denied. The app compares its content fingerprint against the stored digest before cloud export. releases/{examId} requires an existing seal, owner writes, exact recipient membership, time bounds and no listing.

Editors have broad access to the underlying staff workspace. Separate owners are required for tenant isolation. Rules cannot validate arbitrary JSON or prove independent faculty approval. An owner can write a release payload directly. There is no cryptographic signature, recipient-specific encryption, tamper-proof client audit or protection against screenshots. A trusted server should mediate high-stakes decisions. Do not use the pilot as the sole examination custody system.
