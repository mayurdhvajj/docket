"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FrameInfo } from "@/lib/orders";

const Info = createContext<FrameInfo>({ demo: false, mode: "off", needs: 0, quotes: 0, replies: 0, byDocket: 0, talk: false });
/** The counts and mode the sidebar shows, as they were when the page loaded. */
export const useFrame = () => useContext(Info);
export const Frame = ({ info, children }: { info: FrameInfo; children: ReactNode }) => <Info value={info}>{children}</Info>;
