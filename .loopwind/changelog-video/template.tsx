// Changelog Video Template
// Displays version updates with animated changelog entries

export const meta = {
  name: "changelog-video",
  description:
    "Animated changelog video showing version updates, new features, bug fixes, and improvements with staggered reveal animations",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 6 },
  props: {
    version: "string",
    title: "string",
    changes: "string[]",
  },
};

// Simple colored dot icons for different change types
const FeatureIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-2xl text-white font-bold"
    )}
  >
    +
  </div>
);

const BugFixIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-2xl text-white font-bold"
    )}
  >
    !
  </div>
);

const ImprovementIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-2xl text-white font-bold"
    )}
  >
    ^
  </div>
);

const DefaultIcon = ({ tw }: { tw: any }) => (
  <div
    style={tw(
      "w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center text-2xl text-white font-bold"
    )}
  >
    *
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
              "flex bg-primary-foreground/20 px-6 py-2 rounded-full border border-primary-foreground/30"
            )}
          >
            <span style={tw("text-3xl font-mono text-primary-foreground")}>
              {version}
            </span>
          </div>
        </div>

        {/* Title */}
        <div
          style={tw(
            `flex mt-6 ease-out-cubic enter-fade-in-up/${headerStart + 200}/600`
          )}
        >
          <span style={tw("text-7xl font-bold text-primary-foreground")}>
            {title}
          </span>
        </div>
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
        <div style={tw("flex w-24 h-1 bg-primary-foreground/30 rounded-full")} />
      </div>
    </div>
  );
}
