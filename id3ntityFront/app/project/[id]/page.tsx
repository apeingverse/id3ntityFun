import Image from "next/image";
import Link from "next/link";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function ProjectPage({ params }: any) {
  const { id } = params;

  // Dummy project data
  const project = {
  id,
  name: "Apeing",
  description: "",
  imageUrl: "/icon.png",
  socials: {
    twitter: "https://x.com/project",
    discord: "https://discord.gg/project",
  },
  campaigns: [
    { id: "1", title: "Apeing Like" }, // 👈 only one
  ],
};

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-3">
        <Image
          src={project.imageUrl}
          alt={project.name}
          width={80}
          height={80}
          className="mx-auto rounded-full"
        />
        <h1 className="text-3xl font-bold">{project.name}</h1>
        {project.description && (
          <p className="text-gray-500 dark:text-gray-400">
            {project.description}
          </p>
        )}
        <div className="flex items-center justify-center gap-4">
          <a
            href={project.socials.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500"
          >
            Twitter
          </a>
          <a
            href={project.socials.discord}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-500"
          >
            Discord
          </a>
        </div>
        <div className="flex justify-center"></div>
      </div>

      {/* Campaigns */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Campaigns</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {project.campaigns.map((c) => (
            <Link
              key={c.id}
              href={`/campaign/${c.id}`}
              className="rounded-xl border border-black/10 dark:border-white/10 p-4 hover:shadow-md transition"
            >
              <h3 className="text-lg font-semibold">{c.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Click to view details
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}