"use client";

// The actions every screen calls. Each one runs the shared command (./commands) through the store:
// instantly in the browser, and on the server too when this is the live workspace.

import { dispatch, getState } from "./store";
import type { CommandArgs, CommandName, CommandResult } from "./commands";

export { applyExtraction } from "./commands";

const cmd =
  <N extends CommandName>(name: N) =>
  (...args: CommandArgs<N>): CommandResult<N> =>
    dispatch(name, args);

export const receiveCustomerMessage = cmd("receiveCustomerMessage");
export const createEnquiryFromPaste = cmd("createEnquiryFromPaste");
export const setStage = cmd("setStage");
export const updateRequirements = cmd("updateRequirements");
export const resolveConflict = cmd("resolveConflict");
export const generateQuote = cmd("generateQuote");
export const updateQuote = cmd("updateQuote");
export const sendQuote = cmd("sendQuote");
export const acceptQuote = cmd("acceptQuote");
export const customerUpdateQuote = cmd("customerUpdateQuote");
export const customerSubmitDetails = cmd("customerSubmitDetails");
export const customerPayAdvance = cmd("customerPayAdvance");
export const approveDraft = cmd("approveDraft");
export const rejectDraft = cmd("rejectDraft");
export const sendOwnerReply = cmd("sendOwnerReply");
export const setConversation = cmd("setConversation");
export const setTask = cmd("setTask");
export const setOrderStatus = cmd("setOrderStatus");
export const verifyPayment = cmd("verifyPayment");
export const createPaymentLink = cmd("createPaymentLink");
export const refundPayment = cmd("refundPayment");
export const addExpense = cmd("addExpense");
export const upsertProduct = cmd("upsertProduct");
export const importCsv = cmd("importCsv");
export const updateRules = cmd("updateRules");
export const setIntegration = cmd("setIntegration");
export const confirmSupplier = cmd("confirmSupplier");
export const upsertSupplier = cmd("upsertSupplier");
export const followUpAction = cmd("followUpAction");
export const askAssistant = cmd("askAssistant");
export const clearAssistant = cmd("clearAssistant");
export const customerClaimPayment = cmd("customerClaimPayment");
export const updateBusiness = cmd("updateBusiness");
export const acceptQuoteByToken = cmd("acceptQuoteByToken");

/** An id for a new product, unique enough to create it from a form. */
export function newProductId() {
  return `p${getState().seq + 1}${Math.random().toString(36).slice(2, 4)}`;
}
