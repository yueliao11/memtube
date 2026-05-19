/// ProductionRun records a single AI content-creation task on chain.
///
/// State machine:
///   DRAFT (0) → RUNNING (1) → READY (2) → PUBLISHED (3)
///                           ↘ FAILED  (4)
///
/// The run captures the exact memory snapshot used so the workflow is
/// reproducible and auditable.
module memtube::run {
    use std::string::{Self, String};
    use sui::object::{Self, UID, ID};
    use sui::event;
    use sui::clock::{Self, Clock};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use memtube::channel::{Self, Channel};
    use memtube::errors;

    // ─── Status constants ────────────────────────────────────────────────────
    const STATUS_DRAFT: u8     = 0;
    const STATUS_RUNNING: u8   = 1;
    const STATUS_READY: u8     = 2;
    const STATUS_PUBLISHED: u8 = 3;
    const STATUS_FAILED: u8    = 4;

    // ─── Struct ──────────────────────────────────────────────────────────────

    public struct ProductionRun has key, store {
        id: UID,
        channel_id: ID,
        creator: address,
        /// The user's task prompt stored on Walrus
        prompt_blob_id: String,
        prompt_hash: vector<u8>,
        /// Snapshot of channel memory used for this run
        memory_blob_id: String,
        memory_hash: vector<u8>,
        /// Agent execution log uploaded after the run completes
        run_log_blob_id: String,
        run_log_hash: vector<u8>,
        status: u8,
        created_at_ms: u64,
        updated_at_ms: u64,
    }

    // ─── Events ──────────────────────────────────────────────────────────────

    public struct RunCreated has copy, drop {
        run_id: ID,
        channel_id: ID,
        creator: address,
        prompt_blob_id: String,
        memory_blob_id: String,
        timestamp_ms: u64,
    }

    public struct RunStatusChanged has copy, drop {
        run_id: ID,
        old_status: u8,
        new_status: u8,
        run_log_blob_id: String,
        timestamp_ms: u64,
    }

    // ─── Entry functions ──────────────────────────────────────────────────────

    /// Create a new ProductionRun linked to a Channel.
    /// Snapshots the channel's current memory blob + hash for auditability.
    public entry fun create_run(
        channel: &Channel,
        prompt_blob_id: String,
        prompt_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(channel::can_edit(channel, sender), errors::run_no_permission());
        assert!(string::length(&prompt_blob_id) > 0, errors::invalid_blob());

        let now = clock::timestamp_ms(clock);

        let run = ProductionRun {
            id: object::new(ctx),
            channel_id: object::id(channel),
            creator: sender,
            prompt_blob_id,
            prompt_hash,
            memory_blob_id: channel::memory_blob_id(channel),
            memory_hash: channel::memory_hash(channel),
            run_log_blob_id: string::utf8(b""),
            run_log_hash: vector::empty(),
            status: STATUS_DRAFT,
            created_at_ms: now,
            updated_at_ms: now,
        };

        event::emit(RunCreated {
            run_id: object::id(&run),
            channel_id: object::id(channel),
            creator: sender,
            prompt_blob_id: run.prompt_blob_id,
            memory_blob_id: run.memory_blob_id,
            timestamp_ms: now,
        });

        transfer::public_transfer(run, sender);
    }

    /// Transition the run to RUNNING (status = 1).
    /// Only the run creator may call this.
    public entry fun start_run(
        run: &mut ProductionRun,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == run.creator, errors::run_no_permission());
        assert!(run.status == STATUS_DRAFT, errors::bad_status());

        let old = run.status;
        run.status = STATUS_RUNNING;
        run.updated_at_ms = clock::timestamp_ms(clock);

        event::emit(RunStatusChanged {
            run_id: object::id(run),
            old_status: old,
            new_status: run.status,
            run_log_blob_id: run.run_log_blob_id,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    /// Mark the run READY with the agent log uploaded to Walrus.
    public entry fun mark_ready(
        run: &mut ProductionRun,
        run_log_blob_id: String,
        run_log_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == run.creator, errors::run_no_permission());
        assert!(run.status == STATUS_RUNNING, errors::bad_status());
        assert!(string::length(&run_log_blob_id) > 0, errors::invalid_blob());

        let old = run.status;
        run.status = STATUS_READY;
        run.run_log_blob_id = run_log_blob_id;
        run.run_log_hash = run_log_hash;
        run.updated_at_ms = clock::timestamp_ms(clock);

        event::emit(RunStatusChanged {
            run_id: object::id(run),
            old_status: old,
            new_status: run.status,
            run_log_blob_id: run.run_log_blob_id,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    /// General-purpose status update (for FAILED or custom transitions).
    public entry fun update_run_status(
        run: &mut ProductionRun,
        status: u8,
        run_log_blob_id: String,
        run_log_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == run.creator, errors::run_no_permission());
        // Only allow advancing; never go backwards except to FAILED
        assert!(status > run.status || status == STATUS_FAILED, errors::bad_status());

        let old = run.status;
        run.status = status;
        if (string::length(&run_log_blob_id) > 0) {
            run.run_log_blob_id = run_log_blob_id;
            run.run_log_hash = run_log_hash;
        };
        run.updated_at_ms = clock::timestamp_ms(clock);

        event::emit(RunStatusChanged {
            run_id: object::id(run),
            old_status: old,
            new_status: run.status,
            run_log_blob_id: run.run_log_blob_id,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    // ─── Package-internal mutators ────────────────────────────────────────────

    /// Called by package.move after a ContentPackage is published.
    public(package) fun mark_published(run: &mut ProductionRun, clock: &Clock) {
        run.status = STATUS_PUBLISHED;
        run.updated_at_ms = clock::timestamp_ms(clock);
    }

    // ─── Getters ──────────────────────────────────────────────────────────────

    public fun status(run: &ProductionRun): u8 { run.status }
    public fun channel_id(run: &ProductionRun): ID { run.channel_id }
    public fun creator(run: &ProductionRun): address { run.creator }
    public fun memory_blob_id(run: &ProductionRun): String { run.memory_blob_id }
    public fun run_log_blob_id(run: &ProductionRun): String { run.run_log_blob_id }

    public fun status_ready(): u8 { STATUS_READY }
    public fun status_published(): u8 { STATUS_PUBLISHED }
    public fun status_failed(): u8 { STATUS_FAILED }
    public fun status_running(): u8 { STATUS_RUNNING }
}
