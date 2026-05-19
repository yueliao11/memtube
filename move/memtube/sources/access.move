/// Access capability objects for delegation.
///
/// A ChannelCap is a transferable proof that the holder has a specific
/// role on a channel without needing to be in the collaborators VecMap.
/// This is useful for granting temporary or tool-based access.
module memtube::access {
    use std::string::String;
    use sui::object::{Self, UID, ID};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use sui::event;
    use memtube::channel::{Self, Channel};
    use memtube::errors;

    // ─── Struct ───────────────────────────────────────────────────────────────

    /// A transferable capability granting `role` access to `channel_id`.
    public struct ChannelCap has key, store {
        id: UID,
        channel_id: ID,
        channel_name: String,
        role: u8,
        issued_to: address,
        issued_by: address,
    }

    // ─── Events ───────────────────────────────────────────────────────────────

    public struct CapIssued has copy, drop {
        cap_id: ID,
        channel_id: ID,
        issued_to: address,
        role: u8,
    }

    public struct CapRevoked has copy, drop {
        cap_id: ID,
        channel_id: ID,
    }

    // ─── Entry functions ──────────────────────────────────────────────────────

    /// Issue a ChannelCap to `recipient` for the given channel.
    /// Only the channel owner may issue caps.
    public entry fun issue_cap(
        channel: &Channel,
        recipient: address,
        role: u8,
        ctx: &mut TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == channel::owner(channel), errors::not_owner());

        let cap = ChannelCap {
            id: object::new(ctx),
            channel_id: object::id(channel),
            channel_name: channel::name(channel),
            role,
            issued_to: recipient,
            issued_by: sender,
        };

        event::emit(CapIssued {
            cap_id: object::id(&cap),
            channel_id: object::id(channel),
            issued_to: recipient,
            role,
        });

        transfer::public_transfer(cap, recipient);
    }

    /// Revoke a cap by having the holder send it back and burn it.
    public entry fun revoke_cap(cap: ChannelCap) {
        let cap_id = object::id(&cap);
        let channel_id = cap.channel_id;
        let ChannelCap { id, channel_id: _, channel_name: _, role: _, issued_to: _, issued_by: _ } = cap;
        object::delete(id);

        event::emit(CapRevoked { cap_id, channel_id });
    }

    // ─── Getters ──────────────────────────────────────────────────────────────

    public fun role(cap: &ChannelCap): u8 { cap.role }
    public fun cap_channel_id(cap: &ChannelCap): ID { cap.channel_id }
}
