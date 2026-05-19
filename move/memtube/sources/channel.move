/// Channel is the root object in MemTube.
/// It holds:
///   - channel identity (name, description)
///   - a pointer to the current memory manifest blob on Walrus
///   - a hash of that blob for tamper-evidence
///   - collaborator access list
///   - pointer to the latest published ContentPackage
module memtube::channel {
    use std::string::{Self, String};
    use std::option::{Self, Option};
    use sui::event;
    use sui::clock::{Self, Clock};
    use sui::object::{Self, UID, ID};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use sui::vec_map::{Self, VecMap};
    use memtube::errors;

    // ─── Structs ────────────────────────────────────────────────────────────

    /// The Channel object – owned by creator, transferable.
    public struct Channel has key, store {
        id: UID,
        owner: address,
        name: String,
        description: String,
        /// Walrus blob id of the current memory manifest JSON
        memory_blob_id: String,
        /// SHA-256 hash of the memory manifest (32 bytes)
        memory_hash: vector<u8>,
        /// ID of the most-recently published ContentPackage (if any)
        latest_package_id: Option<ID>,
        /// Monotonically increasing; bumped on every memory update and publish
        version: u64,
        /// address → role  (1 = editor, 2 = publisher, 3 = admin)
        collaborators: VecMap<address, u8>,
        created_at_ms: u64,
        updated_at_ms: u64,
    }

    // ─── Events ─────────────────────────────────────────────────────────────

    public struct ChannelCreated has copy, drop {
        channel_id: ID,
        owner: address,
        name: String,
        memory_blob_id: String,
        timestamp_ms: u64,
    }

    public struct MemoryUpdated has copy, drop {
        channel_id: ID,
        version: u64,
        old_memory_blob_id: String,
        new_memory_blob_id: String,
        memory_hash: vector<u8>,
        actor: address,
        timestamp_ms: u64,
    }

    public struct CollaboratorUpdated has copy, drop {
        channel_id: ID,
        collaborator: address,
        role: u8,
        actor: address,
        timestamp_ms: u64,
    }

    // ─── Entry functions ─────────────────────────────────────────────────────

    /// Create a new Channel and transfer it to the caller.
    public entry fun create_channel(
        name: String,
        description: String,
        memory_blob_id: String,
        memory_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        assert!(string::length(&memory_blob_id) > 0, errors::invalid_blob());
        let sender = tx_context::sender(ctx);
        let now = clock::timestamp_ms(clock);

        let channel = Channel {
            id: object::new(ctx),
            owner: sender,
            name,
            description,
            memory_blob_id,
            memory_hash,
            latest_package_id: option::none(),
            version: 1,
            collaborators: vec_map::empty(),
            created_at_ms: now,
            updated_at_ms: now,
        };

        event::emit(ChannelCreated {
            channel_id: object::id(&channel),
            owner: sender,
            name: channel.name,
            memory_blob_id: channel.memory_blob_id,
            timestamp_ms: now,
        });

        transfer::public_transfer(channel, sender);
    }

    /// Replace the channel's memory manifest blob.
    /// Caller must be owner or have role >= 1 (editor).
    public entry fun update_memory(
        channel: &mut Channel,
        new_memory_blob_id: String,
        new_memory_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(can_edit(channel, sender), errors::not_collaborator());
        assert!(string::length(&new_memory_blob_id) > 0, errors::invalid_blob());

        let old = channel.memory_blob_id;
        let now = clock::timestamp_ms(clock);

        channel.memory_blob_id = new_memory_blob_id;
        channel.memory_hash = new_memory_hash;
        channel.version = channel.version + 1;
        channel.updated_at_ms = now;

        event::emit(MemoryUpdated {
            channel_id: object::id(channel),
            version: channel.version,
            old_memory_blob_id: old,
            new_memory_blob_id: channel.memory_blob_id,
            memory_hash: channel.memory_hash,
            actor: sender,
            timestamp_ms: now,
        });
    }

    /// Add or update a collaborator's role.
    /// Only the channel owner can call this.
    public entry fun set_collaborator(
        channel: &mut Channel,
        collaborator: address,
        role: u8,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == channel.owner, errors::not_owner());

        if (vec_map::contains(&channel.collaborators, &collaborator)) {
            *vec_map::get_mut(&mut channel.collaborators, &collaborator) = role;
        } else {
            vec_map::insert(&mut channel.collaborators, collaborator, role);
        };

        channel.updated_at_ms = clock::timestamp_ms(clock);

        event::emit(CollaboratorUpdated {
            channel_id: object::id(channel),
            collaborator,
            role,
            actor: sender,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    /// Remove a collaborator.  Only owner can call.
    public entry fun remove_collaborator(
        channel: &mut Channel,
        collaborator: address,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == channel.owner, errors::not_owner());

        if (vec_map::contains(&channel.collaborators, &collaborator)) {
            vec_map::remove(&mut channel.collaborators, &collaborator);
        };

        channel.updated_at_ms = clock::timestamp_ms(clock);

        event::emit(CollaboratorUpdated {
            channel_id: object::id(channel),
            collaborator,
            role: 0,
            actor: sender,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    // ─── Friend / package-internal mutators ─────────────────────────────────

    /// Called by package.move when a ContentPackage is published.
    public(package) fun set_latest_package(
        channel: &mut Channel,
        package_id: ID,
        clock: &Clock,
    ) {
        channel.latest_package_id = option::some(package_id);
        channel.version = channel.version + 1;
        channel.updated_at_ms = clock::timestamp_ms(clock);
    }

    // ─── Read-only getters ───────────────────────────────────────────────────

    public fun memory_blob_id(channel: &Channel): String { channel.memory_blob_id }
    public fun memory_hash(channel: &Channel): vector<u8> { channel.memory_hash }
    public fun version(channel: &Channel): u64 { channel.version }
    public fun owner(channel: &Channel): address { channel.owner }
    public fun name(channel: &Channel): String { channel.name }

    public fun can_edit(channel: &Channel, actor: address): bool {
        if (actor == channel.owner) { return true };
        if (vec_map::contains(&channel.collaborators, &actor)) {
            let role = *vec_map::get(&channel.collaborators, &actor);
            return role >= 1
        };
        false
    }

    public fun can_publish(channel: &Channel, actor: address): bool {
        if (actor == channel.owner) { return true };
        if (vec_map::contains(&channel.collaborators, &actor)) {
            let role = *vec_map::get(&channel.collaborators, &actor);
            return role >= 2
        };
        false
    }
}
