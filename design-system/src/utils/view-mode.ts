import type { ViewMode } from '../types';

// A type assertion is not carried in a store's initial value, so `'day' as
// ViewMode` reaches the generated component as a plain string and widens the
// ref to Ref<string>. A function call survives codegen with its return type,
// which keeps the calendar's state and CalendarMonthBar's prop in agreement.
export const defaultViewMode = (): ViewMode => 'day';
