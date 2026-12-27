"""
App Tools — operations the host can list and call on the running view.

Demonstrates: AppTool (browser-only and registered function), bind, result,
invoke(), and a CallTool routed through a ToolGateway by the tool resolver.
"""
from prefab_ui.actions import CallTool, SetState
from prefab_ui.app import AppTool, PrefabApp, ResolvedTool, ToolGateway
from prefab_ui.components import Button, Column, Text
from prefab_ui.rx import ERROR, EVENT, RESULT, STATE


def increment(counter_id: str, amount: int = 1) -> dict[str, int]:
    raise AssertionError("Serialization never calls the backend")


def save_note(text: str) -> None:
    raise AssertionError("Serialization never calls the backend")


SCHEMA = {
    "type": "object",
    "properties": {
        "counter_id": {"type": "string"},
        "amount": {"type": "integer", "default": 1},
    },
    "required": ["counter_id"],
    "additionalProperties": False,
}


def resolve(ref):
    if ref is increment:
        return ResolvedTool(
            "counters_increment_abc123",
            local_name="increment",
            description="Increment this counter",
            input_schema=SCHEMA,
            unwrap_result=True,
        )
    return ResolvedTool("notes.save", call_via=ToolGateway("execute"))


add = AppTool(
    "add",
    description="Add to the local tally",
    input_schema={
        "type": "object",
        "properties": {"amount": {"type": "integer", "minimum": 1}},
        "required": ["amount"],
        "additionalProperties": False,
    },
    actions=SetState("tally", STATE.tally + EVENT.amount),
    result={"tally": STATE.tally},
)

backend = AppTool(
    increment,
    bind={"counter_id": STATE.counter_id},
    on_success=SetState("count", RESULT.count),
    on_error=SetState("error", ERROR),
    result={"count": STATE.count},
)

with Column(gap=2) as view:
    Text(STATE.count)
    Button("Increment", on_click=backend.invoke(amount=1))
    Button("Add two", on_click=add.invoke(amount=2))
    Button("Save", on_click=CallTool(save_note, arguments={"text": "{{ note }}"}))

_app = PrefabApp(
    view=view,
    state={"counter_id": "counter-a", "count": 0, "tally": 0, "note": "hi", "error": ""},
    app_tools=[AppTool("get_count", result={"count": STATE.count}), add, backend],
)


class _Resolved:
    """The runner calls `app.to_json()`; this fixture needs a resolver."""

    def to_json(self):
        return _app.to_json(tool_resolver=resolve)


app = _Resolved()
