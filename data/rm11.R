# 主題 11 t 檢定、變異數分析與共變數分析
# 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm11_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm11.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl", "emmeans")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm11_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", x)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) x[[k]] <- if (k == "p") pv(x[[k]]) else if (all(x[[k]] == round(x[[k]]))) sprintf("%.0f", x[[k]]) else n4(x[[k]])
    print(x)
  }

  # 讀取資料，並重新計算平均分數，避免 Excel 小數位數的影響
  d <- as.data.frame(readxl::read_excel("rm_clean.xlsx", sheet = "資料"))
  d$li <- rowMeans(d[c("li1", "li2", "li3")], na.rm = TRUE)
  d$au <- rowMeans(d[c("au1", "au2", "au3")], na.rm = TRUE)
  d$pi <- rowMeans(d[c("pi1", "pi2", "pi3")], na.rm = TRUE)
  d$fdisc <- factor(d$disc, levels = 0:1, labels = c("無揭露", "有揭露"))
  d$fprod <- factor(d$prod, levels = 0:1, labels = c("美妝", "3C"))

  # 由非中心 F 分配計算淨 eta 平方的 95% 信賴區間
  eta <- function(f, a, b) {
    g <- function(p) if (pf(f, a, b) <= p) 0 else uniroot(function(l) pf(f, a, b, ncp = l) - p, c(0, 10 * f * a + 100))$root
    l <- c(g(.975), g(.025)); c(eta2 = f * a / (f * a + b), l / (l + a + b + 1))
  }
  # 變異數分析表：每一項都在其他項目已經放入之後檢定（型三，和 Stata 的 anova 相同）
  aov3 <- function(m) {
    s <- summary(m); f <- s$fstatistic
    cat("N =", length(residuals(m)), "  R 平方 =", n4(s$r.squared), "\n")
    cat("整體模型：F(", f[2], ", ", f[3], ") = ", sprintf("%.2f", f[1]), "  ", pe(pf(f[1], f[2], f[3], lower.tail = FALSE)), "\n", sep = "")
    a <- drop1(m, . ~ ., test = "F")[-1, ]
    tab(data.frame(SS = a[["Sum of Sq"]], df = a$Df, F = a[["F value"]], p = a[["Pr(>F)"]], row.names = rownames(a)))
    cat("誤差：SS =", n4(deviance(m)), "  df =", df.residual(m), "\n"); invisible(a)
  }
  # 邊際平均數：依樣本中各組的比例加權，和 Stata 的 margins 相同
  mar <- function(m, f) {
    r <- as.data.frame(suppressMessages(summary(emmeans::emmeans(m, f, weights = "proportional"), infer = c(TRUE, FALSE))))
    cat("\n邊際平均數與 95% 信賴區間\n")
    tab(data.frame(mean = r$emmean, se = r$SE, lower = r$lower.CL, upper = r$upper.CL, row.names = as.character(r[[1]])))
  }

  say("Welch's t 檢定：看這個結果")
  one <- function(v) { n <- length(v); se <- sd(v) / sqrt(n); q <- qt(.975, n - 1) * se; c(n = n, mean = mean(v), se = se, sd = sd(v), lower = mean(v) - q, upper = mean(v) + q) }
  tab(rbind(t(sapply(split(d$pi, d$fdisc), one)), "合併" = one(d$pi)))
  # 列出 t 檢定的結果；Welch 的自由度常有小數，所以列到小數第 2 位
  tt <- function(r, k) {
    cat("平均數差異（無揭露 - 有揭露）= ", n4(-diff(r$estimate)), "  標準誤 = ", n4(r$stderr), "  95% CI [", n4(r$conf.int[1]), ", ", n4(r$conf.int[2]), "]\n", sep = "")
    cat("t(", sprintf(k, r$parameter), ") = ", n4(r$statistic), "  雙尾 ", pe(r$p.value), "\n", sep = "")
    cat("單尾：無揭露 < 有揭露，", pe(pt(r$statistic, r$parameter)), "；無揭露 > 有揭露，", pe(pt(r$statistic, r$parameter, lower.tail = FALSE)), "\n", sep = "")
  }
  tt(t.test(pi ~ fdisc, data = d), "%.2f")

  say("Cohen's d")
  # 用合併標準差計算，所以由一般 t 檢定的 t 值換算
  r <- t.test(pi ~ fdisc, data = d, var.equal = TRUE)
  n <- table(d$disc); k <- sqrt(1 / n[[1]] + 1 / n[[2]]); tv <- unname(r$statistic); v <- unname(r$parameter)
  nc <- function(p) uniroot(function(l) pt(tv, v, ncp = l) - p, c(tv - 10, tv + 10))$root
  cat("d = ", n4(tv * k), "  95% CI [", n4(nc(.975) * k), ", ", n4(nc(.025) * k), "]\n", sep = "")

  say("一般的獨立樣本 t 檢定：變異數相同時才適用，只供對照")
  tt(r, "%.0f")

  say("Levene 檢定：只供參考，不用來選擇 t 檢定（看 W0）")
  lev <- function(n, f) { z <- abs(d$pi - ave(d$pi, d$disc, FUN = f)); a <- anova(lm(z ~ factor(d$disc))); cat(n, " = ", n4(a$F[1]), "  df(", a$Df[1], ", ", a$Df[2], ")  ", pe(a[["Pr(>F)"]][1]), "\n", sep = "") }
  lev("W0（以平均數為中心）", mean)
  lev("W50（以中位數為中心）", median)
  # 截尾平均數：只用第 10 到第 90 百分位數之間的值，和 Stata 的 robvar 相同
  lev("W10（以截尾平均數為中心）", function(x) { q <- quantile(x, c(.1, .9), type = 2); mean(x[x >= q[1] & x <= q[2]]) })

  say("各組的平均數、標準差與人數")
  for (k in c("平均數", "標準差", "人數")) {
    f <- list("平均數" = mean, "標準差" = sd, "人數" = length)[[k]]
    x <- cbind(tapply(d$pi, list(d$fdisc, d$fprod), f), "合計" = tapply(d$pi, d$fdisc, f))
    cat(k, "\n", sep = ""); tab(rbind(x, "合計" = c(tapply(d$pi, d$fprod, f), f(d$pi))))
  }

  say("二因子變異數分析")
  m <- lm(pi ~ fdisc * fprod, data = d, contrasts = list(fdisc = "contr.sum", fprod = "contr.sum"))
  a <- aov3(m)
  cat("\n淨 eta 平方與 95% 信賴區間\n")
  f <- summary(m)$fstatistic
  e <- rbind(eta(f[[1]], f[[2]], f[[3]]), t(mapply(eta, a[["F value"]], a$Df, df.residual(m))))
  dimnames(e) <- list(c("整體模型", rownames(a)), c("eta2", "lower", "upper")); tab(e)
  mar(m, ~ fdisc); mar(m, ~ fprod)

  say("共變數分析：放入看貼文前的好感度")
  m <- lm(pi ~ fdisc + li, data = d)
  aov3(m)
  mar(m, ~ fdisc)
}
run()
