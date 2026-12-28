import { TextInput, Select, Button, Group } from "@mantine/core";


export default function ListPageToolbar({
  search,
  onSearchChange,
  sortBy,
  onSortByChange,
  order,
  onOrderChange,
  sortOptions,
  onSubmit
}) {
  return (
    <form onSubmit={onSubmit}>
      <Group align="end">
        <TextInput
          label="Search by title"
          placeholder="Search..."
          value={search}
          onChange={(e) => onSearchChange(e.currentTarget.value)}
          style={{ flex: 1 }}
        />

        <Select
          label="Sort by"
          value={sortBy}
          onChange={(v) => onSortByChange(v || sortOptions[0]?.value)}
          data={sortOptions}
        />

        <Select
          label="Order"
          value={order}
          onChange={(v) => onOrderChange(v || "desc")}
          data={[
            { value: "asc", label: "Ascending" },
            { value: "desc", label: "Descending" }
          ]}
        />

        <Button type="submit">Apply</Button>
      </Group>
    </form>
  );
}
