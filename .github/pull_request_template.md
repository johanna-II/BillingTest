# PR Checklist

## Changes

- [ ] Bug fix
- [ ] New feature
- [ ] Refactoring
- [ ] Documentation update
- [ ] Test addition/modification

### Testing

- [ ] Ran tests locally (`poetry run pytest -q` or `poetry run pytest --use-mock -q`)
- [ ] Added new tests (if applicable)
- [ ] All existing tests pass

### Impact Scope

- [ ] `src/billing/` - Core logic
- [ ] `src/mock_server/` - Mock server
- [ ] `tests/` - Test code
- [ ] `web/` - Frontend
- [ ] `workers/billing-api/` - Edge API
- [ ] Configuration files (`.yml`, `.toml`)

### CI Optimization Hints

```yaml
# Use these keywords in PR description or commit message to change CI behavior
[skip ci] - Skip CI completely
[full-test] - Run comprehensive tests on a pull request
```

### Description

<!-- Brief description of changes -->

### Related Issues

<!-- fixes #123 -->
