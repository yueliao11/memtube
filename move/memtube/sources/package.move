/// ContentPackage is the final publishable artifact bundle.
///
/// It stores Walrus blob IDs for:
///   script, subtitles, storyboard, thumbnail, video, decision_log
///   and a top-level manifest that links them all.
///
/// Publishing a package:
///   1. Updates the Channel's latest_package_id
///   2. Bumps the Channel version counter
///   3. Marks the ProductionRun as PUBLISHED
module memtube::package {
    use std::string::String;
    use sui::object::{Self, UID, ID};
    use sui::event;
    use sui::clock::{Self, Clock};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use memtube::channel::{Self, Channel};
    use memtube::run::{Self, ProductionRun};
    use memtube::errors;

    // ─── Struct ───────────────────────────────────────────────────────────────

    public struct ContentPackage has key, store {
        id: UID,
        channel_id: ID,
        run_id: ID,
        publisher: address,
        title: String,
        description: String,
        /// Top-level manifest JSON blob on Walrus
        manifest_blob_id: String,
        manifest_hash: vector<u8>,
        /// Individual artifact blobs (convenience fields for the frontend)
        script_blob_id: String,
        subtitle_blob_id: String,
        storyboard_blob_id: String,
        thumbnail_blob_id: String,
        video_blob_id: String,
        decision_log_blob_id: String,
        /// Channel version at time of publish
        version: u64,
        created_at_ms: u64,
    }

    // ─── Events ───────────────────────────────────────────────────────────────

    public struct PackagePublished has copy, drop {
        package_id: ID,
        channel_id: ID,
        run_id: ID,
        publisher: address,
        title: String,
        manifest_blob_id: String,
        video_blob_id: String,
        version: u64,
        timestamp_ms: u64,
    }

    // ─── Entry functions ──────────────────────────────────────────────────────

    /// Publish a ContentPackage.
    ///
    /// Prerequisites:
    ///   - caller has publish permission on the channel
    ///   - the run belongs to the channel
    ///   - the run is in READY state (status == 2)
    public entry fun publish_package(
        channel: &mut Channel,
        run: &mut ProductionRun,
        title: String,
        description: String,
        manifest_blob_id: String,
        manifest_hash: vector<u8>,
        script_blob_id: String,
        subtitle_blob_id: String,
        storyboard_blob_id: String,
        thumbnail_blob_id: String,
        video_blob_id: String,
        decision_log_blob_id: String,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(channel::can_publish(channel, sender), errors::pkg_no_permission());
        assert!(run::channel_id(run) == object::id(channel), errors::channel_mismatch());
        assert!(run::status(run) == run::status_ready(), errors::run_not_ready());

        let now = clock::timestamp_ms(clock);
        let new_version = channel::version(channel) + 1;

        let pkg = ContentPackage {
            id: object::new(ctx),
            channel_id: object::id(channel),
            run_id: object::id(run),
            publisher: sender,
            title,
            description,
            manifest_blob_id,
            manifest_hash,
            script_blob_id,
            subtitle_blob_id,
            storyboard_blob_id,
            thumbnail_blob_id,
            video_blob_id,
            decision_log_blob_id,
            version: new_version,
            created_at_ms: now,
        };

        channel::set_latest_package(channel, object::id(&pkg), clock);
        run::mark_published(run, clock);

        event::emit(PackagePublished {
            package_id: object::id(&pkg),
            channel_id: object::id(channel),
            run_id: object::id(run),
            publisher: sender,
            title: pkg.title,
            manifest_blob_id: pkg.manifest_blob_id,
            video_blob_id: pkg.video_blob_id,
            version: new_version,
            timestamp_ms: now,
        });

        transfer::public_transfer(pkg, sender);
    }

    // ─── Getters ──────────────────────────────────────────────────────────────

    public fun manifest_blob_id(pkg: &ContentPackage): String { pkg.manifest_blob_id }
    public fun script_blob_id(pkg: &ContentPackage): String { pkg.script_blob_id }
    public fun video_blob_id(pkg: &ContentPackage): String { pkg.video_blob_id }
    public fun version(pkg: &ContentPackage): u64 { pkg.version }
    public fun channel_id(pkg: &ContentPackage): ID { pkg.channel_id }
    public fun run_id(pkg: &ContentPackage): ID { pkg.run_id }
    public fun publisher(pkg: &ContentPackage): address { pkg.publisher }
}
