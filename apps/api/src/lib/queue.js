// Позволяет любому месту в коде «разбудить» воркер, не дожидаясь следующего интервала.
let tick = () => {};
export const setQueueTick = (fn) => (tick = fn);
export const notifyQueue = () => tick();
