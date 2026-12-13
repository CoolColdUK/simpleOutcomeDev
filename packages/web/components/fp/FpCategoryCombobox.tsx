'use client';

import {useEffect, useMemo, useRef} from 'react';
import {Combobox, Portal, useFilter, useListCollection} from '@chakra-ui/react';

export interface FpCategoryComboboxOption {
  readonly value: string;
  readonly label: string;
}

export interface FpCategoryComboboxProps {
  readonly options: readonly FpCategoryComboboxOption[];
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly placeholder: string;
  readonly ariaLabel: string;
  readonly maxW?: string;
  readonly size?: 'sm' | 'md';
}

interface FpCategoryComboboxItem {
  readonly value: string;
  readonly label: string;
}

const EMPTY_OPTION_VALUE = '__fp_category_empty__';

function toComboboxValue(value: string): string {
  return value === '' ? EMPTY_OPTION_VALUE : value;
}

function fromComboboxValue(value: string): string {
  return value === EMPTY_OPTION_VALUE ? '' : value;
}

export default function FpCategoryCombobox({
  options,
  value,
  onValueChange,
  placeholder,
  ariaLabel,
  maxW,
  size = 'md',
}: FpCategoryComboboxProps) {
  const {contains} = useFilter({sensitivity: 'base'});
  const items = useMemo<readonly FpCategoryComboboxItem[]>(
    () => options.map((option) => ({value: toComboboxValue(option.value), label: option.label})),
    [options],
  );
  const itemsKey = useMemo(() => items.map((item) => `${item.value}\u0000${item.label}`).join('\n'), [items]);
  const itemsRef = useRef(items);
  const {collection, filter, set} = useListCollection<FpCategoryComboboxItem>({
    initialItems: [...items],
    filter: contains,
  });

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    set([...itemsRef.current]);
  }, [itemsKey, set]);

  const selected = options.some((option) => option.value === value) ? [toComboboxValue(value)] : [];

  return (
    <Combobox.Root
      collection={collection}
      value={selected}
      onValueChange={(details) => onValueChange(fromComboboxValue(details.value[0] ?? ''))}
      onInputValueChange={(details) => {
        if (details.reason === 'input-change' || details.reason === undefined) {
          filter(details.inputValue);
          return;
        }
        if (details.reason === 'clear-trigger') {
          filter('');
        }
      }}
      onOpenChange={(details) => {
        if (details.open && details.reason !== 'input-change') {
          filter('');
        }
      }}
      openOnClick
      inputBehavior="autohighlight"
      positioning={{sameWidth: true}}
      width="full"
      maxW={maxW}
      minW={maxW === undefined ? undefined : '160px'}
      size={size}
    >
      <Combobox.Control>
        <Combobox.Input
          placeholder={placeholder}
          aria-label={ariaLabel}
          onFocus={(event) => event.currentTarget.select()}
        />
        <Combobox.IndicatorGroup>
          <Combobox.ClearTrigger aria-label="Clear category" />
          <Combobox.Trigger />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      <Portal>
        <Combobox.Positioner zIndex="popover">
          <Combobox.Content maxH="240px" overflowY="auto">
            <Combobox.Empty>No matching categories</Combobox.Empty>
            {collection.items.map((item) => (
              <Combobox.Item item={item} key={item.value}>
                {item.label}
                <Combobox.ItemIndicator />
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  );
}
