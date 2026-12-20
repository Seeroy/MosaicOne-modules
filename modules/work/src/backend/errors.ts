import { ModuleError } from "@mosaic/sdk";

// the owner reads the words of the code in locales, the message is for the model

export class TimerAlreadyRunning extends ModuleError {
  constructor() {
    super("TIMER_RUNNING", {}, "A timer on this is already running");
  }
}

export class NoTimer extends ModuleError {
  constructor() {
    super("NO_TIMER", {}, "No timer is running");
  }
}

export class EntryNotFound extends ModuleError {
  constructor() {
    super("ENTRY_NOT_FOUND", {}, "There is no such entry: look it up with work.entries");
  }
}

export class ProjectNotFound extends ModuleError {
  constructor(name: string) {
    super("PROJECT_NOT_FOUND", {}, `There is no project "${name}": the names are in work.status`);
  }
}

export class ProjectNameTaken extends ModuleError {
  constructor(name: string) {
    super("PROJECT_NAME_TAKEN", {}, `A project "${name}" already exists`);
  }
}

export class BadTime extends ModuleError {
  constructor(message: string) {
    super("BAD_TIME", {}, message);
  }
}
