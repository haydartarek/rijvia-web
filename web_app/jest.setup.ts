import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "node:util";

Object.assign(globalThis, { TextDecoder, TextEncoder });

// jsdom does not implement scrolling; tests that assert it replace this stub.
if (typeof window !== "undefined") window.scrollTo = () => {};
