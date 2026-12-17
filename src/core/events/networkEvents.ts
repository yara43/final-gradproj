/**
 * PhishGuard Structural Network Event Observer & Analyzer
 * 
 * Extracts only safe, structural security indicators from observable network requests
 * (e.g. cross-origin status, HTTP methods, destination hostnames, timing correlation).
 * 
 * STRICT PRIVACY MANDATE:
 * NEVER inspects, captures, or persists request bodies, passwords, cookies, or authorization tokens.
 */

import { NetworkSecurityEvent, ThreatSeverity } from './eventTypes';
import {approvedProviders,httpOrigin} from '../config/loginPolicy';

export interface RawNetworkRequestObservation {
  tabId: number;
  frameId?: number;
  documentId?: string;
  pageUrl: string;
  requestUrl: string;
  method: string;
  type: string; // xmlhttprequest, fetch, sub_frame, other
  timeStamp?: number;
}

export function createNetworkSecurityEvent(
  obs: RawNetworkRequestObservation,
  hasActiveCredentialForm: boolean = false, loginProviders: Record<string,string[]> = {}
): NetworkSecurityEvent {
  let pageHostname = '';
  let destHostname = '';
  let pageOrigin = '';

  try {
    const pageParsed = new URL(obs.pageUrl.startsWith('http') ? obs.pageUrl : 'https://' + obs.pageUrl);
    pageHostname = pageParsed.hostname.toLowerCase();
    pageOrigin = pageParsed.origin;
  } catch {
    pageHostname = obs.pageUrl.toLowerCase();
    pageOrigin = obs.pageUrl;
  }

  try {
    const destParsed = new URL(obs.requestUrl.startsWith('http') ? obs.requestUrl : 'https://' + obs.requestUrl);
    destHostname = destParsed.hostname.toLowerCase();
  } catch {
    destHostname = obs.requestUrl.toLowerCase();
  }

  const destOrigin=httpOrigin(obs.requestUrl);
  const isCrossOrigin=!!destOrigin && pageOrigin!==destOrigin;
  const isTrustedFederated=approvedProviders(pageOrigin,loginProviders).includes(destOrigin ?? '');

  const isWrite = ['POST', 'PUT', 'PATCH'].includes(obs.method.toUpperCase());

  // Correlation: An asynchronous cross-origin POST on a page with active credential inputs to an UNTRUSTED destination
  // Request contents are not inspected. Co-occurrence is not credential exfiltration.
  const sensitiveSubmissionPattern = false;
  const coincidentRequest = isCrossOrigin && isWrite && hasActiveCredentialForm && !isTrustedFederated;

  let severity: ThreatSeverity = 'SAFE';
  let eventType: NetworkSecurityEvent['type'] = 'NETWORK_REQUEST_OBSERVED';
  let title = 'Network Request Observed';
  let description = `${obs.method} request to ${destHostname}`;

  if (isTrustedFederated) {
    severity = 'SAFE';
    eventType = 'NETWORK_REQUEST_OBSERVED';
    title = `Legitimate approved provider Request`;
    description = `Authorized communication with trusted provider (${destHostname}).`;
  } else if (coincidentRequest) {
    severity = 'LOW';
    eventType = 'CROSS_ORIGIN_REQUEST_OBSERVED';
    title = 'External request observed on a sensitive page';
    description = `Request to ${destHostname}; its contents were not inspected and it may be unrelated to the form.`;
  } else if (isCrossOrigin && isWrite) {
    severity = 'MEDIUM';
    eventType = 'CROSS_ORIGIN_REQUEST_OBSERVED';
    title = 'Cross-Origin Form or Data Submission';
    description = `${obs.method} submission directed to external domain (${destHostname}) differing from page origin (${pageHostname}).`;
  } else if (isCrossOrigin) {
    severity = 'LOW';
    eventType = 'CROSS_ORIGIN_REQUEST_OBSERVED';
    title = 'Cross-Origin Communication';
    description = `Sub-resource request to ${destHostname}.`;
  }

  return {
    id: `net_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: obs.timeStamp || Date.now(),
    tabId: obs.tabId,
    frameId: obs.frameId,
    documentId: obs.documentId,
    pageUrl: obs.pageUrl,
    pageOrigin,
    type: eventType,
    severity,
    title,
    description,
    destinationHostname: destHostname,
    isSameOrigin: !isCrossOrigin,
    isCrossOrigin,
    method: obs.method.toUpperCase(),
    destinationUrl: obs.requestUrl,
    requestType: obs.type,
    sensitiveSubmissionPattern,
    evidence: {
      method: obs.method.toUpperCase(),
      destinationHostname: destHostname,
      pageHostname,
      isCrossOrigin,
      requestType: obs.type,
      sensitiveSubmissionPattern,
      isTrustedFederated
    }
  };
}
