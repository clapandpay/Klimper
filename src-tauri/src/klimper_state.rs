// SPDX-License-Identifier: AGPL-3.0-or-later
//! Klimper's plugins read Sage's state with `app.state::<AppState>()`, and Tauri finds managed
//! state by its exact type. Each plugin names that type itself, since it cannot depend on this
//! crate. When Sage changed it from `Arc<Mutex<Sage>>` to `Arc<RwLock<Sage>>` (merge #21,
//! 2026-11-18), the plugins still compiled and every command that touched Sage panicked at
//! runtime, so connected websites, partial offers and auctions never answered.
//!
//! This function only compiles while every plugin's `AppState` is the type managed here, so
//! the next such change fails the build instead.

use crate::app_state::AppState;

#[allow(dead_code)]
fn klimper_plugins_find_sages_state(state: &AppState) {
    let _: tauri_plugin_klimper_xchonnect::wallet::AppState = state.clone();
    let _: tauri_plugin_klimper_partial_offers::AppState = state.clone();
    let _: tauri_plugin_klimper_auctions::AppState = state.clone();
}
