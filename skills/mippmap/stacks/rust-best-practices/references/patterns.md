# Rust patterns

Code examples for rows in `SKILL.md`. The language-agnostic rules are in the **code-best-practices** skill.

## Sized integers and checked arithmetic

```rust
// Don't. usize changes width by target, and `as` wraps silently.
fn total(items: &[Item]) -> usize {
    items.iter().map(|item| item.price as usize).sum()
}

// Do. A sized type, overflow is an error, and the index stays usize.
fn total_cents(items: &[Item]) -> Result<u64, TotalError> {
    items.iter().try_fold(0u64, |sum_cents, item| {
        sum_cents.checked_add(item.price_cents).ok_or(TotalError::Overflow)
    })
}
```

## Assertions

```rust
const SECTOR_BYTES: u32 = 4096;
const BLOCK_BYTES: u32 = 64 * 1024;
const _: () = assert!(BLOCK_BYTES % SECTOR_BYTES == 0);

fn write_block(block: &Block) {
    assert!(block.len_bytes() <= BLOCK_BYTES, "block too large: {} bytes", block.len_bytes());
    assert!(block.checksum_valid(), "block {} has a bad checksum", block.id());
    // ...
}

fn read_block(bytes: &[u8]) -> Block {
    let block = Block::decode(bytes);
    // Paired with the write-side check.
    assert!(block.checksum_valid(), "block {} read back with a bad checksum", block.id());
    block
}
```

## Bounded concurrency

```rust
const JOB_QUEUE_COUNT_MAX: usize = 1024;
const FETCH_CONCURRENCY_MAX: usize = 8;
const FETCH_TIMEOUT: Duration = Duration::from_secs(5);

let (job_sender, job_receiver) = tokio::sync::mpsc::channel(JOB_QUEUE_COUNT_MAX);
let fetch_permits = Arc::new(Semaphore::new(FETCH_CONCURRENCY_MAX));

let _permit = fetch_permits.acquire().await?;
let response = tokio::time::timeout(FETCH_TIMEOUT, client.get(url).send()).await??;
```

## Move out of a borrow without cloning

```rust
fn a_to_b(e: &mut MyEnum) {
    if let MyEnum::A { name, x: 0 } = e {
        *e = MyEnum::B { name: std::mem::take(name) };
    }
}
```

## Enums over bool parameters

```rust
// Don't. Unreadable at the call site, and can't grow a third mode.
Widget::new(true, false);

// Do.
Widget::new(Size::Small, Shape::Round);
```

## Sealed traits

```rust
pub trait TheTrait: private::Sealed { /* ... */ }

mod private {
    pub trait Sealed {}
    impl Sealed for u32 {}
}
```

## Send check at compile time

```rust
const _: () = {
    const fn assert_send<T: Send>() {}
    assert_send::<MyClient>();
};
```

## Closures with mixed ownership

```rust
let job = {
    let config = config.clone();
    move || run(config, data)
};
```
