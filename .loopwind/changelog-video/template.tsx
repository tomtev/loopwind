// Changelog Video Template
// Displays version updates with animated changelog entries

export const meta = {
  name: "changelog-video",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 6 },
  props: {
    version: "string",
    title: "string",
    changes: "string[]",
  },
};

// Icons for different change types
const FeatureIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-8 h-8 rounded-full bg-green-500 flex items-center justify-center"
    )}
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  </div>
);

const BugFixIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-8 h-8 rounded-full bg-red-500 flex items-center justify-center"
    )}
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="12" y1="8" x2="12" y2="12"></line>
      <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
  </div>
);

const ImprovementIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center"
    )}
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="18 15 12 9 6 15"></polyline>
    </svg>
  </div>
);

const DefaultIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center"
    )}
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4"></circle>
    </svg>
  </div>
);

// Get icon based on change text content
function getIcon(change: string, tw: any) {
  const lowerChange = change.toLowerCase();
  if (
    lowerChange.includes("fix") ||
    lowerChange.includes("bug") ||
    lowerChange.includes("patch")
  ) {
    return <BugFixIcon tw={tw} />;
  }
  if (
    lowerChange.includes("new") ||
    lowerChange.includes("add") ||
    lowerChange.includes("feature")
  ) {
    return <FeatureIcon tw={tw} />;
  }
  if (
    lowerChange.includes("improve") ||
    lowerChange.includes("update") ||
    lowerChange.includes("enhance")
  ) {
    return <ImprovementIcon tw={tw} />;
  }
  return <DefaultIcon tw={tw} />;
}

interface ChangelogVideoProps {
  version: string;
  title: string;
  changes: string[];
  tw: (classes: string) => React.CSSProperties;
  frame: number;
  progress: number;
}

export default function ChangelogVideo({
  version,
  title,
  changes,
  tw,
}: ChangelogVideoProps) {
  // Calculate stagger timing for each change item
  // Header animates first (0-600ms), then items stagger every 300ms
  const headerStart = 0;
  const itemBaseStart = 600;
  const itemStagger = 300;

  return (
    <div
      style={tw(
        "flex flex-col w-full h-full bg-gradient-to-br from-primary to-gray-900 p-16"
      )}
    >
      {/* Header section */}
      <div style={tw("flex flex-col mb-12")}>
        {/* Version badge */}
        <div
          style={tw(
            `flex items-center ease-out-cubic enter-fade-in-down/${headerStart}/500`
          )}
        >
          <div
            style={tw(
              "bg-primary-foreground/20 px-6 py-2 rounded-full border border-primary-foreground/30"
            )}
          >
            <span style={tw("text-3xl font-mono text-primary-foreground")}>
              {version}
            </span>
          </div>
        </div>

        {/* Title */}
        <h1
          style={tw(
            `text-7xl font-bold text-primary-foreground mt-6 ease-out-cubic enter-fade-in-up/${headerStart + 200}/600`
          )}
        >
          {title}
        </h1>
      </div>

      {/* Changes list */}
      <div style={tw("flex flex-col gap-6 flex-1")}>
        {changes.map((change, index) => {
          const itemStart = itemBaseStart + index * itemStagger;
          return (
            <div
              key={index}
              style={tw(
                `flex items-center gap-6 bg-white/10 rounded-2xl p-6 ease-out-cubic enter-fade-in-left/${itemStart}/500`
              )}
            >
              {getIcon(change, tw)}
              <span
                style={tw("text-3xl text-primary-foreground leading-relaxed")}
              >
                {change}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer decoration */}
      <div
        style={tw(
          `flex items-center justify-center mt-8 ease-out enter-fade-in/${itemBaseStart + changes.length * itemStagger + 300}/600`
        )}
      >
        <div style={tw("w-24 h-1 bg-primary-foreground/30 rounded-full")} />
      </div>
    </div>
  );
}
