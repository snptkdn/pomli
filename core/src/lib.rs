use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct PomodoroTimer {
    remaining_seconds: u32,
    is_running: bool,
    // Future: Office simulation state
}

#[wasm_bindgen]
impl PomodoroTimer {
    #[wasm_bindgen(constructor)]
    pub fn new() -> PomodoroTimer {
        console_error_panic_hook::set_once();
        PomodoroTimer {
            remaining_seconds: 25 * 60,
            is_running: false,
        }
    }

    pub fn tick(&mut self) {
        if self.is_running && self.remaining_seconds > 0 {
            self.remaining_seconds -= 1;
        } else if self.remaining_seconds == 0 {
            self.is_running = false;
        }
    }

    pub fn start(&mut self) {
        self.is_running = true;
    }

    pub fn pause(&mut self) {
        self.is_running = false;
    }

    pub fn reset(&mut self) {
        self.is_running = false;
        self.remaining_seconds = 25 * 60;
    }

    pub fn get_seconds(&self) -> u32 {
        self.remaining_seconds
    }

    pub fn is_running(&self) -> bool {
        self.is_running
    }
}