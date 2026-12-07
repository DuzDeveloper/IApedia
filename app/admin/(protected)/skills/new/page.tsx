import { connection } from "next/server";
import { SkillEditor } from "@/components/admin/skill-editor";
import { loadEditorOptions } from "@/lib/admin-options";

export default async function NewSkillPage() {
  await connection();
  const options = await loadEditorOptions();

  return (
    <SkillEditor
      mode="create"
      initial={{
        name: "",
        slug: "",
        shortDescription: "",
        longDescription: "",
        repoUrl: "",
        status: "DRAFT",
        categoryId: options.categories[0]?.id ?? "",
        subcategoryId: "",
        tagIds: [],
        coverIndex: 0,
        media: [],
        sections: [],
      }}
      categories={options.categories}
      tags={options.tags}
    />
  );
}
