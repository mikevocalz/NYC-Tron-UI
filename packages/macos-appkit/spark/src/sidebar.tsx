import { Children, Fragment, cloneElement, isValidElement, type ReactNode } from 'react';
import { Sidebar as SparkSidebar, SidebarItem as SparkSidebarItem, getSidebarAvailability, type SidebarProps, type SidebarItemProps } from '@legendapp/spark/ui/sidebar';
import { requireAppKit } from './native-availability.ts';
export type { SidebarProps, SidebarItemProps, SidebarItemData, SidebarSelectionEvent } from '@legendapp/spark/ui/sidebar';

function sparkRows(children: ReactNode): ReactNode {
  return Children.map(children, child => {
    // Spark reads row props and compares element types before it renders
    // children. The package's availability wrapper cannot reach that render.
    if (isValidElement<SidebarItemProps>(child) && child.type === SidebarItem) return <SparkSidebarItem {...child.props} />;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return cloneElement(child, undefined, sparkRows(child.props.children));
    }
    return child;
  });
}

/** Controlled native selection: the app/router alone decides selectedId. */
export function Sidebar(props: SidebarProps) {
  requireAppKit('Sidebar', getSidebarAvailability());
  if (props.items !== undefined) return <SparkSidebar {...props} />;
  return <SparkSidebar {...props}>{sparkRows(props.children)}</SparkSidebar>;
}

export function SidebarItem(props: SidebarItemProps) {
  requireAppKit('SidebarItem', getSidebarAvailability());
  return <SparkSidebarItem {...props} />;
}
