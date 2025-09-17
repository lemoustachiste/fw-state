export interface makerOf<T> {
	new (...args: any[]): T;
}
export interface Subscription {
	dispose: () => void;
}
export declare class Bus {
	private listeners;
	subscribe<T>(type: makerOf<T>, cb: (message: T) => void): Subscription;
	publish<T>(message: T): void;
}
export interface HandlerWrapper {
	handle(method: () => Promise<void> | void, headArgument: any, ...tailArguments: any[]): Promise<void> | void;
}
export declare function handle(fn: any, wrapper?: makerOf<HandlerWrapper>): (target: any, method: any) => void;
export declare function waitFor(storeToWaitOn: any): (waiter: any) => void;
export interface ContainerGetter {
	get<T>(ctor: makerOf<T>): T;
}
export declare function setupStores(getter: ContainerGetter, ...stores: makerOf<Store<any>>[]): void;
export declare function dispatch(event: any): Promise<void>;
export declare abstract class Store<T> {
	state: T;
	private stateSet;
	private waiters;
	private localBus;
	constructor();
	protected abstract defaultState(): T;
	protected setState(newStateFn: (currentState: T) => T): void;
	wait(): Promise<void>;
	onStateChanged(cb: () => void): Subscription;
}

export {};
