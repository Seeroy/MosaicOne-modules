/** the wall clock of the device as `HH:mm`, only to preset which meal is being written */
export const nowTime = (): string => new Date().toTimeString().slice(0, 5);
