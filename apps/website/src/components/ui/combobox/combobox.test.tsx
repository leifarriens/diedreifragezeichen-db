// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox, type ComboboxItem } from "./combobox";

afterEach(() => {
  cleanup();
});

describe("Combobox", () => {
  it("filters available items as the user types", async () => {
    const items: ComboboxItem<string>[] = [
      { label: "Dorette Hugo", value: "Dorette Hugo" },
      { label: "André Marx", value: "André Marx" },
    ];

    render(
      <Combobox
        items={items}
        label="Sprechrollen"
        multiple
        placeholder="z.B. Dorette Hugo"
      />,
    );

    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.input(input, {
      inputType: "insertText",
      target: { value: "Dorette" },
    });

    expect(
      await screen.findByRole("option", { name: "Dorette Hugo" }),
    ).toBeTruthy();
    expect(screen.queryByRole("option", { name: "André Marx" })).toBeNull();
  });

  it("selects and clears an item in single-select mode", async () => {
    const items: ComboboxItem<string>[] = [
      { label: "Dorette Hugo", value: "dorette" },
    ];
    const onValueChange = vi.fn();

    render(
      <Combobox
        items={items}
        label="Sprechrolle"
        onValueChange={onValueChange}
        placeholder="Name wählen"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Optionen öffnen" }));
    fireEvent.click(await screen.findByRole("option", { name: "Dorette Hugo" }));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(items[0]);

    fireEvent.click(screen.getByRole("button", { name: "Auswahl löschen" }));
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
  });

  it("shows an empty state when no items match", async () => {
    render(<Combobox items={[]} label="Sprechrollen" multiple />);

    fireEvent.click(screen.getByRole("button", { name: "Optionen öffnen" }));
    expect(await screen.findByText("Keine Optionen gefunden.")).toBeTruthy();
  });

  it("removes a selected item from multiple-select mode", () => {
    const selectedItem: ComboboxItem<string> = {
      label: "Dorette Hugo",
      value: "dorette",
    };
    render(
      <Combobox
        defaultValue={[selectedItem]}
        items={[selectedItem]}
        label="Sprechrollen"
        multiple
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Dorette Hugo entfernen" }));
    expect(screen.queryByText("Dorette Hugo")).toBeNull();
  });
});
