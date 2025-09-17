'use strict';

/*! *****************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise */


function __awaiter(thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
}

class Bus {
    constructor() {
        this.listeners = new Map();
    }
    subscribe(type, cb) {
        let listeners = this.listeners.get(type);
        if (listeners == null) {
            listeners = [];
            this.listeners.set(type, listeners);
        }
        listeners.push(cb);
        return {
            dispose: () => {
                let listeners = this.listeners.get(type);
                if (listeners == null)
                    return;
                const idx = listeners.indexOf(cb);
                if (idx > -1) {
                    listeners.splice(idx, 1);
                }
            },
        };
    }
    publish(message) {
        let listeners = this.listeners.get(message.constructor);
        if (listeners != null) {
            listeners.forEach(l => l(message));
        }
    }
}

const handlers = new Map();
function handle(fn, wrapper) {
    return function (target, method) {
        handlers.set(fn, handlers.get(fn) || []);
        handlers.set(fn, handlers.get(fn).concat([{ target, method, wrapper }]));
    };
}
const waitForGraph = new Map();
function waitFor(storeToWaitOn) {
    return function (waiter) {
        waitForGraph.set(waiter, storeToWaitOn);
    };
}
function groupByAsMap(things, on) {
    const map = new Map();
    things.forEach((thing) => {
        const result = on(thing);
        map.set(result, map.get(result) || []);
        map.set(result, map.get(result).concat([thing]));
    });
    return map;
}
let container = null;
function setupStores(getter, ...stores) {
    container = getter;
    stores.forEach(s => getter.get(s));
}
function dispatchOnStore(event, handlers, target, dispatchRuns) {
    return __awaiter(this, void 0, void 0, function* () {
        // if we have already run, GET OUTA HERE
        if (dispatchRuns.get(target.constructor))
            return;
        const wait = waitForGraph.get(target.constructor);
        if (wait && dispatchRuns.get(wait) == null) {
            yield performDispatch(event, wait, dispatchRuns);
        }
        const promises = [];
        // todo, cache these
        const instance = container.get(target.constructor);
        for (let hi = 0; hi < handlers.length; hi++) {
            let result;
            if (handlers[hi].wrapper) {
                const callHandler = () => {
                    return instance[handlers[hi].method].apply(instance, [event]);
                };
                const wrapperInstance = container.get(handlers[hi].wrapper);
                result = wrapperInstance.handle.apply(wrapperInstance, [callHandler, event]);
            }
            else {
                result = instance[handlers[hi].method].apply(instance, [event]);
            }
            if (result instanceof Promise) {
                promises.push(result);
            }
        }
        if (promises.length > 0) {
            yield Promise.all(promises);
        }
        dispatchRuns.set(target.constructor, true);
    });
}
function performDispatch(event_1) {
    return __awaiter(this, arguments, void 0, function* (event, onlyTarget = null, dispatchRuns = new Map()) {
        const eventHandlers = handlers.get(event.constructor);
        if (eventHandlers == null)
            return;
        let groupedHandlers = groupByAsMap(eventHandlers, eh => eh.target);
        if (onlyTarget) {
            if (groupedHandlers.get(onlyTarget)) {
                let onlyTargetGroup = groupedHandlers.get(onlyTarget);
                groupedHandlers = new Map();
                groupedHandlers.set(onlyTarget, onlyTargetGroup);
            }
            else {
                // welp, nothing to handle here.. move along
                return;
            }
        }
        for (let [target, handlers] of groupedHandlers) {
            yield dispatchOnStore(event, handlers, target, dispatchRuns);
        }
    });
}
function dispatch(event) {
    if (handlers.has(event.constructor)) {
        return performDispatch(event);
    }
}
class StoreStateChanged {
}
class Store {
    constructor() {
        this.stateSet = false;
        this.waiters = [];
        this.localBus = new Bus();
        this.state = this.defaultState();
    }
    setState(newStateFn) {
        const newState = newStateFn(this.state);
        Object.assign(this.state, newState);
        this.localBus.publish(new StoreStateChanged());
        if (!this.stateSet) {
            this.stateSet = true;
            this.waiters.forEach(w => w());
            this.waiters = [];
        }
    }
    // this will return a promise that waits for the
    // first time setState is called (so when something other than the defaultState
    // is called
    wait() {
        if (this.stateSet)
            return Promise.resolve();
        return new Promise((res) => {
            this.waiters.push(res);
        });
    }
    onStateChanged(cb) {
        return this.localBus.subscribe(StoreStateChanged, cb);
    }
}

exports.Bus = Bus;
exports.Store = Store;
exports.dispatch = dispatch;
exports.handle = handle;
exports.setupStores = setupStores;
exports.waitFor = waitFor;
