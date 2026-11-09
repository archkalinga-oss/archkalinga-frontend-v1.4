# Six React skills to practice

Professional React developers build these skills through repeated habits: handling edge cases, keeping code understandable, and checking how the app behaves for users.

## 1. Advanced forms

**What it does:** Manages user input, validation, error messages, and submission. Advanced forms also handle conditional fields, repeated field groups, file uploads, and multiple steps.

**Habit to build:** Think through empty, invalid, loading, successful, and failed submissions. Give fields clear labels, show useful errors, preserve input after failures, and prevent duplicate submissions. Server-side validation is still required.

**Practice:** Build a three-step project inquiry form with contact details, project requirements, and a review screen. Validate each step, preserve values when navigating backward, and show a recoverable submission error.

## 2. State management

**What it does:** Keeps track of information that changes and determines which parts of the interface should update. This includes local UI state, information shared between components, and data fetched from a server.

**Habit to build:** Keep state close to where it is used. Lift it when components need to coordinate, derive values instead of storing duplicates, and distinguish server data from UI state. Use a reducer when transitions become complex.

**Practice:** Build a project list with search, category filters, and favorites. Calculate the filtered list from the projects and selected filters. Explain which state belongs in the page, which belongs in a child component, and which should survive a refresh.

## 3. Custom hooks

**What it does:** Packages reusable React logic into functions such as `useFavorites` or `useDebouncedValue`. Each call has its own state unless the hook explicitly connects to shared storage or a shared store.

**Habit to build:** Extract a hook when related logic has a clear responsibility. Call hooks at the top level of components or other hooks, keep dependencies accurate, and clean up subscriptions and timers.

**Practice:** Create `useDebouncedValue` for a search field. Verify that rapid typing updates the debounced value only after the delay and that changing the value or unmounting clears the previous timer.

## 4. Component architecture

**What it does:** Organizes an interface into components with clear responsibilities and predictable props. Composition lets small pieces work together to build larger features.

**Habit to build:** Separate components when they have a distinct purpose, keep APIs small, and use semantic HTML. Include keyboard interaction, accessible labels, and visible focus states as part of implementation.

**Practice:** Build a project gallery from a filter bar, project cards, and an empty state. Reuse the project card in a featured-project section without copying its markup.

## 5. Performance optimization

**What it does:** Improves responsiveness, rendering speed, and loading time by addressing expensive work and unnecessary downloads.

**Habit to build:** Measure before optimizing. Use profiling to locate slow interactions, keep state updates focused, load heavy features when needed, and add memoization only when it addresses a measured cost.

**Practice:** Build a searchable list with many projects. Record how filtering behaves, identify the main cost, apply one improvement, and compare the same interaction before and after the change.

## 6. Testing components

**What it does:** Checks that components behave as users expect and catches regressions when code changes. Useful tests cover interactions and observable results.

**Habit to build:** Test through accessible labels, roles, and visible content. Cover the main workflow plus meaningful loading, empty, validation, and failure states. Keep tests independent of internal component structure.

**Practice:** Test the inquiry form: invalid input shows an error, valid input reaches the review step, submission shows progress, and a failed request preserves the entered values and allows retrying.

## A repeatable practice routine

1. Choose one small feature and define its expected behavior.
2. Build the main workflow, then handle its edge cases.
3. Review state ownership, component boundaries, and accessibility.
4. Test the important interactions and measure any suspected slowdown.
5. Write down what you learned and improve one part of the implementation.
