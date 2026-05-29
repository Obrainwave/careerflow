SET session_replication_role = replica;
SET session_replication_role = DEFAULT;
SELECT setval('job_postings_id_seq', COALESCE((SELECT MAX(id) FROM job_postings), 1));
