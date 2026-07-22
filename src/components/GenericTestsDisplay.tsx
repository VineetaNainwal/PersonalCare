import React, { useState } from 'react';
import { FlaskConical, ChevronDown, ChevronUp, Eye } from 'lucide-react';

export interface TestParam {
  label: string;
  value: string;
}

export interface TestGroup {
  title: string;
  params: TestParam[];
}

export function parseGenericTests(rawText: string): TestGroup[] {
  if (!rawText || !rawText.trim()) return [];

  const text = rawText.trim();
  const lines = text.split(/\n|\|/).map(l => l.trim()).filter(Boolean);

  let currentTitle = 'Custom Tests';
  const groups: TestGroup[] = [];
  let currentParams: TestParam[] = [];

  const pushGroup = () => {
    if (currentParams.length > 0) {
      groups.push({ title: currentTitle, params: [...currentParams] });
      currentParams = [];
    }
  };

  for (const line of lines) {
    // Match panel title alone like "LFT:"
    if (/^[A-Za-z0-9\s\-\(\)\/]+:$/.test(line)) {
      pushGroup();
      currentTitle = line.replace(':', '').trim();
      continue;
    }

    // Match "Title: Key1: Val1 Key2: Val2..." or "Key: Val"
    const titleMatch = line.match(/^([A-Za-z0-9\s\-\(\)\/]{2,30}):\s*(.+)$/);
    if (titleMatch) {
      const potentialTitle = titleMatch[1].trim();
      const rest = titleMatch[2].trim();

      if (rest.includes(':')) {
        pushGroup();
        currentTitle = potentialTitle;
        parseKeyValuePairs(rest, currentParams);
        continue;
      } else {
        currentParams.push({ label: potentialTitle, value: rest });
        continue;
      }
    }

    const hasKV = parseKeyValuePairs(line, currentParams);
    if (!hasKV) {
      currentParams.push({ label: 'Result', value: line });
    }
  }

  pushGroup();

  if (groups.length === 0 && text) {
    return [{ title: 'Custom Test', params: [{ label: 'Details', value: text }] }];
  }

  return groups;
}

function parseKeyValuePairs(str: string, outParams: TestParam[]): boolean {
  // Regex to extract Key: Value pairs from strings like "Uric Acid: 6.0 mg/dL Albumin: 4.7 g/dL..."
  const regex = /([\w\s\/\-\(\)\%\.\^\#]+?):\s*([0-9\.]+(?:\s*[a-zA-Z\/\%\^\#]+)?|[a-zA-Z0-9\.\s\-\+\<\>]+)(?=\s+[\w\s\/\-\(\)\%\.\^\#]+:|$)/g;
  
  let match;
  let count = 0;
  while ((match = regex.exec(str)) !== null) {
    const label = match[1].trim();
    const value = match[2].trim();
    if (label && value) {
      outParams.push({ label, value });
      count++;
    }
  }

  return count > 0;
}

interface GenericTestsDisplayProps {
  rawText?: string;
  compact?: boolean;
  isMobile?: boolean;
}

export const GenericTestsDisplay: React.FC<GenericTestsDisplayProps> = ({ rawText, compact = false, isMobile = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showModal, setShowModal] = useState(false);

  if (!rawText || !rawText.trim()) {
    return <span className="text-gray-300 italic text-xs">-</span>;
  }

  const groups = parseGenericTests(rawText);

  return (
    <div className="w-full relative space-y-1.5">
      {groups.map((group, gIdx) => {
        const hasMoreThanTwo = group.params.length > 2;
        const visibleParams = !isExpanded && hasMoreThanTwo ? group.params.slice(0, 2) : group.params;
        const hiddenCount = group.params.length - 2;

        return (
          <div 
            key={gIdx}
            className="p-2 bg-[#FDF9F2] border border-[#F5E6CC] rounded-lg text-left space-y-1.5 transition-all hover:border-[#E8D4B0]"
          >
            {/* Header: Title & Compact Toggle */}
            <div className="flex items-center justify-between gap-1 border-b border-[#F5E6CC]/70 pb-1">
              <div className="flex items-center gap-1 min-w-0">
                <FlaskConical className="w-3 h-3 text-natural-brown shrink-0" />
                <span className="text-[11px] font-bold text-natural-brown-dark truncate uppercase tracking-wider">
                  {group.title}
                </span>
              </div>

              {hasMoreThanTwo && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                  }}
                  className="text-[10px] font-bold text-natural-brown hover:text-natural-brown-dark flex items-center gap-0.5 bg-white/80 hover:bg-white px-1.5 py-0.5 rounded border border-[#F5E6CC] transition-colors shrink-0"
                >
                  {isExpanded ? (
                    <>Less <ChevronUp className="w-3 h-3" /></>
                  ) : (
                    <>+{hiddenCount} More <ChevronDown className="w-3 h-3" /></>
                  )}
                </button>
              )}
            </div>

            {/* Compact Key-Value Pairs (CBC Style Layout) */}
            <div className="grid grid-cols-1 gap-y-1 gap-x-2">
              {visibleParams.map((param, pIdx) => (
                <div 
                  key={pIdx}
                  className="flex items-center justify-between gap-2 text-[11px] leading-tight"
                >
                  <span className="text-[10px] font-semibold text-natural-label uppercase tracking-tight truncate max-w-[130px]">
                    {param.label}
                  </span>
                  <span className="font-bold text-natural-title text-[11px] whitespace-nowrap shrink-0">
                    {param.value}
                  </span>
                </div>
              ))}
            </div>

            {/* View Full Dialog Link if hidden */}
            {hasMoreThanTwo && !isExpanded && (
              <div className="pt-0.5 text-center border-t border-[#F5E6CC]/40">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowModal(true);
                  }}
                  className="text-[10px] font-bold text-natural-brown hover:underline inline-flex items-center gap-1"
                >
                  <Eye className="w-2.5 h-2.5" /> View all {group.params.length} params
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* Modal for Viewing All Parameters */}
      {showModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-white rounded-2xl p-5 max-w-md w-full border border-natural-border shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-natural-border pb-3">
              <h3 className="text-base font-bold text-natural-title flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-natural-brown" />
                <span>Generic Lab Test Details</span>
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-natural-bg rounded-lg text-natural-muted font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
              {groups.map((group, gIdx) => (
                <div key={gIdx} className="space-y-2">
                  <h4 className="text-xs font-bold text-natural-brown uppercase tracking-wider bg-[#FDF9F2] px-3 py-1.5 rounded-lg border border-[#F5E6CC]">
                    {group.title}
                  </h4>
                  <div className="divide-y divide-natural-border border border-natural-border rounded-xl overflow-hidden">
                    {group.params.map((param, pIdx) => (
                      <div key={pIdx} className="flex justify-between items-center px-3 py-2 text-xs hover:bg-natural-bg/50">
                        <span className="font-medium text-natural-muted">{param.label}</span>
                        <span className="font-bold text-natural-title">{param.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowModal(false)}
              className="w-full py-2.5 bg-natural-sage text-white rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-natural-sage/90 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
