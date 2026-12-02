import { Table } from "../components/tavola/table";
import { Sections } from "../components/tavola/sections";
import { LangRoot } from "../i18n/ui";

export default function Page() {
  return (
    <LangRoot>
      <Table />
      <Sections />
    </LangRoot>
  );
}
