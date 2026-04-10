-- Purge demo P2P data
DELETE FROM p2p_timeline 
WHERE reference IN ('BC-2026-001','BC-2026-002','BC-2026-003','BC-2025-045',
                    'BC-2026-004','BC-2026-005','BC-2026-006','BC-2026-007','BC-2026-008');

-- Add UNIQUE constraint on reference for upsert support
ALTER TABLE p2p_timeline ADD CONSTRAINT p2p_timeline_reference_unique UNIQUE (reference);