import { Select as SelectPrimitive } from "@base-ui/react/select";

import { CaretDownIcon, CaretUpIcon, CheckIcon } from "@/components/icons";

import { popupVariants } from "../shared/popup";

export function Select<Value, Multiple extends boolean | undefined = false>({
  items,
  label,
  placeholder,
  ...rest
}: SelectPrimitive.Root.Props<Value, Multiple> & {
  items: { label: string; value: Value }[];
  label: string;
  placeholder?: string;
}): React.JSX.Element {
  return (
    <SelectPrimitive.Root items={items} {...rest}>
      <div className="flex max-w-md flex-col gap-1 text-sm leading-5 font-bold text-neutral-100">
        <SelectPrimitive.Label className="cursor-default">
          {label}
        </SelectPrimitive.Label>
        <SelectPrimitive.Trigger className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg border border-neutral-400 bg-transparent px-2 text-sm leading-5 font-normal text-neutral-100 transition-colors hover:border-neutral-100 focus-visible:[outline:auto] data-disabled:border-neutral-500 data-disabled:text-neutral-400">
          <SelectPrimitive.Value
            className="data-placeholder:text-neutral-400"
            placeholder={placeholder}
          />
          <SelectPrimitive.Icon className="flex w-6 items-center justify-center text-neutral-300">
            <CaretDownIcon />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
      </div>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner className="z-50 select-none" sideOffset={4}>
          <SelectPrimitive.Popup
            className={popupVariants({
              className:
                "w-[var(--anchor-width)] max-w-[var(--available-width)] origin-[var(--transform-origin)] transition-[scale,opacity] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            })}
          >
            <SelectPrimitive.ScrollUpArrow className="top-0 z-[1] flex h-4 w-full cursor-default items-center justify-center bg-ddf-blue-950/50 text-center text-xs text-neutral-300 backdrop-blur-2xl before:absolute before:left-0 before:h-full before:w-full before:content-[''] data-[side=none]:before:top-[-100%]">
              <CaretUpIcon />
            </SelectPrimitive.ScrollUpArrow>
            <SelectPrimitive.List className="relative max-h-[min(22.5rem,var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1">
              {items.map(({ label, value }) => (
                <SelectPrimitive.Item
                  className="grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 rounded-lg p-2 text-sm leading-4 select-none data-highlighted:bg-ddf-blue-600 data-highlighted:text-white data-selected:bg-ddf-blue-700 data-selected:text-ddf-blue-100 data-selected:data-highlighted:bg-ddf-blue-600 data-selected:data-highlighted:text-white"
                  key={label}
                  value={value}
                >
                  <SelectPrimitive.ItemIndicator className="col-start-1 text-ddf-blue-300">
                    <CheckIcon />
                  </SelectPrimitive.ItemIndicator>
                  <SelectPrimitive.ItemText className="col-start-2">
                    {label}
                  </SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
            <SelectPrimitive.ScrollDownArrow className="bottom-0 z-[1] flex h-4 w-full cursor-default items-center justify-center bg-ddf-blue-950/50 text-center text-xs text-neutral-300 backdrop-blur-2xl before:absolute before:left-0 before:h-full before:w-full before:content-[''] data-[side=none]:before:bottom-[-100%]">
              <CaretDownIcon />
            </SelectPrimitive.ScrollDownArrow>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
