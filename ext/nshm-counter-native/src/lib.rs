//! The Rust of `nshm-counter`: the count itself, which `src/index.tsx` draws.
//!
//! It lives in `ext/nshm-counter-native/src/lib.rs`, where `nsh init --template
//! mixed` puts an app's Rust; the `[lib] path` in `Cargo.toml` names it, since
//! a standalone nshm keeps one package at its root.
//!
//! TSX imports what `#[native_module]` registers from `nshm-counter/native`,
//! the specifier below. Its TypeScript declarations are generated from these
//! types, doc comments included, into an app's `.nsh/types`.

use nsh_core::prelude::*;

/// What the crate exports to TSX, imported from `nshm-counter/native`.
#[native_module("nshm-counter/native")]
fn native(registry: &mut Registry) {
    registry.class::<Counter>();
}

/// A count kept in Rust.
#[class]
pub struct Counter {
    count: u32,
}

#[class]
impl Counter {
    /// A counter at 0.
    pub fn new() -> Self {
        Counter { count: 0 }
    }

    /// Adds one; the new count.
    pub fn increment(&mut self) -> u32 {
        self.count += 1;
        self.count
    }

    /// The count.
    #[getter]
    pub fn count(&self) -> u32 {
        self.count
    }
}

impl Default for Counter {
    fn default() -> Self {
        Counter::new()
    }
}

#[cfg(test)]
mod tests {
    use super::Counter;

    #[test]
    fn counts_up_from_zero() {
        let mut counter = Counter::new();
        assert_eq!(counter.count(), 0);
        assert_eq!(counter.increment(), 1);
        assert_eq!(counter.count(), 1);
    }
}
