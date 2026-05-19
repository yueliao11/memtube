module memtube::errors {
    // channel.move
    const E_NOT_OWNER: u64 = 1001;
    const E_NOT_COLLABORATOR: u64 = 1002;
    const E_INVALID_BLOB: u64 = 1003;

    // run.move
    const E_RUN_NO_PERMISSION: u64 = 2001;
    const E_BAD_STATUS: u64 = 2002;

    // package.move
    const E_PKG_NO_PERMISSION: u64 = 3001;
    const E_RUN_NOT_READY: u64 = 3002;
    const E_CHANNEL_MISMATCH: u64 = 3003;

    public fun not_owner(): u64 { E_NOT_OWNER }
    public fun not_collaborator(): u64 { E_NOT_COLLABORATOR }
    public fun invalid_blob(): u64 { E_INVALID_BLOB }
    public fun run_no_permission(): u64 { E_RUN_NO_PERMISSION }
    public fun bad_status(): u64 { E_BAD_STATUS }
    public fun pkg_no_permission(): u64 { E_PKG_NO_PERMISSION }
    public fun run_not_ready(): u64 { E_RUN_NOT_READY }
    public fun channel_mismatch(): u64 { E_CHANNEL_MISMATCH }
}
