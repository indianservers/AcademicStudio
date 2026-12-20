export async function localApproved(scopes) {
  const results = [];
  for (let i = 0; i < scopes.length; i += 250) {
    const response = await fetch("/mysql-library/approved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scopes: scopes.slice(i, i + 250) }),
    });
    if (!response.ok) throw Error("Local MySQL is unavailable.");
    results.push(...(await response.json()));
  }
  return results;
}
