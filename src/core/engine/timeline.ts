import {
  SecurityTimelineEvent,
  DetectionSignal,
  Verdict,
  ThreatSeverity,
  FormAnalysisMetadata,
  RedirectAnalysisData,
  SocialEngineeringMetadata,
  DownloadSecurityContext,
  SecurityAnalysisResult
} from '../types';

function formatEventTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toTimeString().split(' ')[0] || '';
}

export function finalizeSecurityTimeline(
  analysis: Pick<SecurityAnalysisResult, 'timeline' | 'score' | 'verdict' | 'severity'>,
  correlationReason?: string,
  tabChange?: { timestamp: number; description: string; phishingEvidence: boolean }
): SecurityTimelineEvent[] {
  const assessment = analysis.timeline.find(event => event.type === 'RISK_CALC');
  if (!assessment) return analysis.timeline;

  const events = analysis.timeline.filter(event => event.type !== 'RISK_CALC');
  if (tabChange) {
    events.push({
      id: `ev_tab_change_${tabChange.timestamp}`,
      timestamp: tabChange.timestamp,
      timeString: formatEventTime(tabChange.timestamp),
      type: 'TABNABBING',
      title: tabChange.phishingEvidence ? 'Tabnabbing Warning' : 'Background Tab Changed',
      description: tabChange.description,
      severity: tabChange.phishingEvidence ? 'HIGH' : 'LOW'
    });
  }
  events.sort((a, b) => a.timestamp - b.timestamp);
  const timestamp = Math.max(Date.now(), events.at(-1)?.timestamp ?? assessment.timestamp);
  events.push({
    ...assessment,
    timestamp,
    timeString: formatEventTime(timestamp),
    title: `Assessment Completed: ${analysis.score}/100 (${analysis.verdict.replace(/_/g, ' ')})`,
    description: correlationReason ?? assessment.description,
    severity: analysis.severity
  });
  return events;
}

/**
 * Builds a chronological security activity timeline for an evaluated page
 */
export function buildSecurityTimeline(params: {
  url: string;
  domain: string;
  timestamp: number;
  score: number;
  verdict: Verdict;
  severity: ThreatSeverity;
  signals: DetectionSignal[];
  formMeta?: FormAnalysisMetadata | null;
  redirectData?: RedirectAnalysisData | null;
  socialMeta?: SocialEngineeringMetadata | null;
  downloadContext?: DownloadSecurityContext | null;
  isAllowlisted?: boolean;
  isBlocklisted?: boolean;
}): SecurityTimelineEvent[] {
  const events: SecurityTimelineEvent[] = [];
  const baseTime = params.timestamp;

  // 1. Navigation Event
  const isHttps = params.url.startsWith('https:');
  events.push({
    id: `ev_nav_${baseTime}`,
    timestamp: baseTime,
    timeString: formatEventTime(baseTime),
    type: 'NAVIGATION',
    title: 'Page Navigation Observed',
    description: `Navigated to ${params.domain} (${isHttps ? 'HTTPS Encrypted' : 'Unencrypted HTTP'}).`,
    severity: isHttps ? 'SAFE' : 'HIGH'
  });

  // 2. Redirect Chain Event (if any)
  if (params.redirectData && params.redirectData.hopCount > 1) {
    events.push({
      id: `ev_redir_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: 'REDIRECT_CHAIN',
      title: `${params.redirectData.hopCount}-Hop Navigation Redirect`,
      description: `Observed redirect chain transition from ${params.redirectData.initialUrl.slice(0, 45)}...`,
      severity: params.redirectData.hasUrlShortener ? 'MEDIUM' : 'LOW'
    });
  }

  // 3. Domain & Reputation Evaluation
  if (params.isAllowlisted) {
    events.push({
      id: `ev_rep_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: 'DOMAIN_EVAL',
      title: 'Trusted Domain Verified',
      description: `Domain is verified in local trusted allowlist catalog.`,
      severity: 'SAFE'
    });
  } else if (params.isBlocklisted) {
    events.push({
      id: `ev_rep_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: 'DOMAIN_EVAL',
      title: 'Known Threat Match Flagged',
      description: `Domain matched local security threat intelligence database.`,
      severity: 'CRITICAL'
    });
  } else {
    // Lookalike / Typosquat signals
    const typoSignals = params.signals.filter(s => s.category === 'TYPOSQUATTING');
    if (typoSignals.length > 0) {
      for (const sig of typoSignals) {
        events.push({
          id: `ev_typo_${sig.id}_${baseTime}`,
          timestamp: baseTime,
          timeString: formatEventTime(baseTime),
          type: 'DOMAIN_EVAL',
          title: sig.title,
          description: sig.description,
          severity: sig.severity
        });
      }
    } else {
      events.push({
        id: `ev_domain_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: 'DOMAIN_EVAL',
        title: 'Domain Structure Inspected',
        description: `URL authority, entropy, and character mappings evaluated.`,
        severity: 'SAFE'
      });
    }
  }

  // 4. Form & DOM Security Inspection
  if (params.formMeta) {
    if (params.formMeta.hasPasswordInput) {
      events.push({
        id: `ev_form_pwd_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: 'FORM_SECURITY',
        title: 'Credential Entry Form Detected',
        description: 'Page contains active password/authentication input fields.',
        severity: 'LOW'
      });
    }

    const crossOriginForms = (params.formMeta.suspiciousForms || []).filter(f => f.isCrossOrigin && f.hasPasswordField);
    if (crossOriginForms.length > 0) {
      events.push({
        id: `ev_form_cross_${baseTime}`,
        timestamp: baseTime,
        timeString: formatEventTime(baseTime),
        type: 'FORM_SECURITY',
        title: 'Cross-Origin Form Target Flagged',
        description: `Form posts credentials to an external host: ${crossOriginForms[0].action.slice(0, 45)}...`,
        severity: 'CRITICAL'
      });
    }
  }

  // 5. Social Engineering Inspection
  if (params.socialMeta && params.socialMeta.detectedPhrases.length > 0) {
    events.push({
      id: `ev_soc_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: 'SOCIAL_ENGINEERING',
      title: 'Coercive Social Engineering Cue',
      description: `Observed: ${params.socialMeta.detectedPhrases.slice(0, 2).join('; ')}`,
      severity: 'HIGH'
    });
  }

  // 6. Download Context (if any)
  if (params.downloadContext) {
    events.push({
      id: `ev_down_${baseTime}`,
      timestamp: baseTime,
      timeString: formatEventTime(baseTime),
      type: 'DOWNLOAD_CONTEXT',
      title: 'File Download Initiated',
      description: `File "${params.downloadContext.filename}" download triggered from current tab context.`,
      severity: params.downloadContext.isDangerousOrigin ? 'CRITICAL' : 'MEDIUM'
    });
  }

  // 7. Risk Calculation & Action
  events.push({
    id: `ev_calc_${baseTime}`,
    timestamp: baseTime,
    timeString: formatEventTime(baseTime),
    type: 'RISK_CALC',
    title: `Assessment Completed: ${params.score}/100 (${params.verdict.replace('_', ' ')})`,
    description: params.score < 20 
      ? 'Clean baseline security posture affirmed.'
      : `${params.signals.length} security signal(s) evaluated.`,
    severity: params.severity
  });

  return events;
}
