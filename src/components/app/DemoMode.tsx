"use client";

import { createContext, useContext, type ReactNode } from "react";

const Demo = createContext(false);
/** True on every screen of a visitor's demo shop. */
export const useDemo = () => useContext(Demo);
export const DemoMode = ({ on, children }: { on: boolean; children: ReactNode }) => <Demo value={on}>{children}</Demo>;
