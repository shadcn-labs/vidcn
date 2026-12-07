import { ComponentSource } from "@/components/component-source";
import registry from "@/registry.json";

const IGNORED = /(^|\/)(LICENSE|NOTICE)$/;

export const RegistrySource = ({ name }: { name: string }) => {
  const item = registry.items.find((entry) => entry.name === name);
  if (!item) {
    return null;
  }

  const files = item.files.filter((file) => !IGNORED.test(file.path));

  return files.map((file) => (
    <ComponentSource
      key={file.path}
      path={file.path}
      title={file.target.replace(/^@components\//, "components/")}
    />
  ));
};
