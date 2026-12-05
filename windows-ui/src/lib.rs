//! Cadence-win UI core: talks to the `cadence` CLI and parses its JSON.
//! The UI never opens the SQLite file itself. Every read and write goes through the CLI.
pub mod cli;
pub mod model;
