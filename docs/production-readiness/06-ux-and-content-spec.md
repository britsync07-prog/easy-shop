# UX and content specification

## Product standard

The product must help a first-time seller understand what to do next, recover from mistakes, and verify real operational state. A screen is complete only when it works on a small mobile viewport, keyboard navigation, slow network, and empty/error states.

## Onboarding experience

| Step | User sees | System must do |
| --- | --- | --- |
| Account | simple fields, password guidance, verification status | preserve data, rate-limit, prevent account enumeration |
| Store identity | name, subdomain availability, examples | reserve atomically and explain URL/domain impact |
| Business setup | currency, address, policy, support contact | validate only required launch information |
| Products | create one item or import spreadsheet | preview errors before commit and explain stock/pricing rules |
| Payments/delivery | clear choices and optional integration labels | explain unavailable methods and resulting buyer experience |
| Preview | buyer-mode mobile/desktop preview | show actual configured content |
| Launch | readiness checklist and test order | block only actionable requirements and provide a safe test path |

## Operational UI rules

- Show current state, owner, last action, and next allowed action on orders, shipments, payments, imports, campaigns, and connections.
- Use user language: Book courier, Mark proof reviewed, Send for approval. Avoid internal status codes.
- Dangerous actions require consequence text, confirmation, and a safe retry/undo path where feasible.
- Empty states explain why there is no data and present the primary next action.
- Errors include what happened, whether data was saved, what the user can do now, and an incident/reference ID if support is needed.
- Long work shows queued/running/completed/failed status, not an optimistic completion message.

## Inbox and social UX

- Conversation view shows channel, customer identity, assigned teammate, policy eligibility, automation status, order draft, and history.
- AI content is editable before send when not explicitly enabled for low-risk auto-replies.
- Create order draft is prominent and carries conversation context; the seller confirms every missing/ambiguous field.
- Comment automation setup explicitly previews public text, private message behavior, trigger keywords, exclusions, and channel-specific support.

## Accessibility and localization

- Meet WCAG 2.2 AA for keyboard use, visible focus, semantic labels, contrast, errors, dialogs, tables, and status announcements.
- Support locale-aware dates, numbers, currency, addresses, names, phone formats, and right-to-left layouts where target markets require it.
- Do not encode business meaning only by color or icon. Provide text and accessible status labels.

