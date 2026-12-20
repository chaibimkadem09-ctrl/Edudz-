async function runScout() {
  if (running) return;

  setRunning(true);
  setMessage("");
  setError("");
  setScoutResult(null);

  try {
    const token = await getToken();
    const enabledSources = sources.filter(
      (source) => source.is_enabled
    );

    if (enabledSources.length === 0) {
      throw new Error("لا توجد مصادر مفعّلة للبحث.");
    }

    let totalFound = 0;
    let checked = 0;
    let succeeded = 0;
    const errors: string[] = [];

    for (const source of enabledSources) {
      setMessage(`جار البحث في: ${source.name}`);

      try {
        const response = await fetch("/api/scout/run", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            source_id: source.id,
          }),
          cache: "no-store",
        });

        const text = await response.text();
        let result: any;

        try {
          result = JSON.parse(text);
        } catch {
          throw new Error("استجابة الخادم غير صالحة.");
        }

        checked += result.sources_checked || 0;
        totalFound += result.resources_found || 0;
        succeeded += result.sources_succeeded || 0;

        if (!response.ok || !result.success) {
          errors.push(
            `${source.name}: ${result.message || "فشل البحث"}`
          );
        }

        if (Array.isArray(result.errors)) {
          errors.push(...result.errors);
        }
      } catch (err: any) {
        errors.push(
          `${source.name}: ${err.message || "تعذر الاتصال"}`
        );
      }
    }

    const details: ScoutResult = {
      success: succeeded > 0,
      message:
        succeeded > 0
          ? "انتهى البحث في المصادر."
          : "لم ينجح البحث في أي مصدر.",
      resources_found: totalFound,
      sources_checked: checked,
      sources_succeeded: succeeded,
      errors,
    };

    setScoutResult(details);
    setMessage(details.message);

    if (succeeded === 0) {
      setError("تعذر اكتشاف الموارد من المصادر المفعّلة.");
    }

    await loadData();
  } catch (err: any) {
    setError(err.message || "حدث خطأ أثناء تشغيل البحث.");
  } finally {
    setRunning(false);
  }
}
