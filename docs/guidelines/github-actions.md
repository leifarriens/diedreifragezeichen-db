# GitHub Actions guidelines

Follow these guidelines when writing GitHub Actions workflows and composite actions, including shell scripts, step outputs, and AWS SSM parameters.

## Keep expressions out of shell scripts

Do not interpolate `${{ ... }}` expressions directly into a `run:` script. Pass dynamic values through a step- or job-level `env:` entry, then reference the environment variable in the script. This keeps expression contents as data instead of inserting them into shell source.

```yaml
- name: Deploy
  env:
    DEPLOY_ENVIRONMENT: ${{ inputs.environment }}
  run: deploy --environment "$DEPLOY_ENVIRONMENT"
```

Quote shell variable expansions, including values passed as command arguments. Environment variables do not sanitize their contents: validate values where appropriate, and never pass them to `eval` or another shell command string. Do not enable shell tracing around secrets.

Expressions belong directly in non-shell workflow fields that require them, such as `if:`, `with:`, and `working-directory:`. Prefer the appropriate field over putting an expression in a script.

## Shell scripts

- In composite actions, specify `shell: bash` on every step that uses `run:`. Composite action run steps require an explicit shell.
- For a one-command `run:` step, rely on the command's exit status. Do not add `set -euo pipefail` just for a single command.
- For a multi-command Bash script that uses variables, conditionals, command substitutions, or pipelines, start with `set -euo pipefail`. This explicitly enables `pipefail` in an ordinary workflow step. Do not broadly disable failure handling with `set +e` or hide failures with `|| true` or `|| echo ""`. Handle expected optional outcomes explicitly.
- Quote paths such as `"$GITHUB_ENV"` and `"$GITHUB_OUTPUT"`.

## Passing values between steps

- Use a shell variable when the value is only needed in the current step.
- Append `NAME=value` to `"$GITHUB_ENV"` when later steps in the same job need an environment variable. It is not available in the step that writes it.
- Append `name=value` to `"$GITHUB_OUTPUT"` when a later step should consume a named output. Give the producing step an `id`; use a job output to pass non-secret values to another job. GitHub may suppress job outputs that contain secrets. Retrieve secrets in the consuming job instead.
- Prefer `printf '%s=%s\n' "$name" "$value"` over `echo` when writing values to GitHub environment or output files. This is predictable for values that contain backslashes or begin with option-like text.
- The simple `NAME=value` form is for single-line values. Use GitHub's delimiter format for multiline values, with a delimiter that does not occur in the value.
