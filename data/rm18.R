# 主題 18 統合分析
# 需要的檔案：rm18.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm18_R.txt，圖存成 rm18_R_forest.png 與 rm18_R_funnel.png
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
# setwd("C:/你的資料夾")
# source("rm18.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl", "metafor")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm18_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位；沒有數值的格子寫成 -
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", round(x, 4) + 0)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) {
      v <- x[[k]]
      s <- if (k == "p") pv(v) else if (all(v == round(v), na.rm = TRUE)) sprintf("%.0f", v) else n4(v)
      s[is.na(v)] <- "-"; x[[k]] <- s
    }
    print(x)
  }
  z975 <- qnorm(.975)

  d <- as.data.frame(readxl::read_excel("rm18.xlsx", sheet = "資料"))
  d$product <- c("美妝", "3C")[d$prod + 1]

  say("計算每篇的效果值 g 與標準誤")
  d$N <- d$n1 + d$n0
  d$sp <- sqrt(((d$n1 - 1) * d$sd1^2 + (d$n0 - 1) * d$sd0^2) / (d$N - 2))
  d$g <- (d$m1 - d$m0) / d$sp * (1 - 3 / (4 * d$N - 9))
  d$se <- sqrt(d$N / (d$n1 * d$n0) + d$g^2 / (2 * (d$N - 3.94)))
  d$w <- 1 / d$se^2
  tab(data.frame(d[c("product", "N", "sp", "g", "se", "w")], row.names = d$study))

  # 統合：method 可以是 FE（固定效果）、DL（DerSimonian-Laird）或 REML
  ma <- function(method, x = d) metafor::rma(yi = x$g, sei = x$se, method = method, slab = x$study)
  # 異質性：固定效果模型的 I2 與 H2 由 Q 計算，其他由 metafor 計算
  het <- function(m) {
    df <- m$k - m$p; fe <- m$method == "FE"
    c(df = df, Q = m$QE, p = m$QEp, tau2 = if (fe) NA else m$tau2, I2 = if (fe) max(0, 100 * (m$QE - df) / m$QE) else m$I2, H2 = if (fe) m$QE / df else m$H2)
  }
  # 95% 預測區間：用自由度 k - 2 的 t 分配，和 Stata 相同
  pint <- function(m) m$b[1] + c(-1, 1) * qt(.975, m$k - 2) * sqrt(m$tau2 + m$se^2)
  show <- function(m, pred = FALSE) {
    h <- het(m); g <- as.numeric(m$yi); s <- sqrt(m$vi)
    cat("研究數 = ", m$k, if (!is.na(h[["tau2"]])) paste0("  tau2 = ", n4(h[["tau2"]])), "  I2 = ", sprintf("%.2f", h[["I2"]]), "%  H2 = ", sprintf("%.2f", h[["H2"]]), "\n", sep = "")
    tab(data.frame(g = c(g, m$b[1]), lower = c(g - z975 * s, m$ci.lb), upper = c(g + z975 * s, m$ci.ub), weight = c(as.numeric(weights(m)), NA), row.names = c(m$slab, "theta")))
    if (pred) cat("95% 預測區間 [", paste(n4(pint(m)), collapse = ", "), "]\n", sep = "")
    cat("theta = 0 的檢定：z = ", sprintf("%.2f", m$zval), "  ", pe(m$pval), "\n", sep = "")
    cat("同質性檢定：Q = chi2(", h[["df"]], ") = ", sprintf("%.2f", h[["Q"]]), "  ", pe(h[["p"]]), "\n", sep = "")
  }

  say("固定效果模型")
  fe <- ma("FE"); show(fe)
  say("隨機效果模型與預測區間")
  dl <- ma("DL"); show(dl, TRUE)
  say("改用 REML 估計")
  show(ma("REML"), TRUE)

  say("分組分析")
  s <- list("美妝" = ma("DL", d[d$prod == 0, ]), "3C" = ma("DL", d[d$prod == 1, ])); a <- c(s, list("整體" = dl))
  tab(t(sapply(a, function(m) c(k = m$k, theta = m$b[1], lower = m$ci.lb, upper = m$ci.ub))))
  cat("\n異質性\n"); tab(t(sapply(a, het)))
  e <- sapply(s, function(m) m$b[1]); w <- 1 / sapply(s, function(m) m$se)^2; Q <- sum(w * (e - sum(w * e) / sum(w))^2)
  cat("組間差異檢定：Q_b = chi2(1) = ", sprintf("%.2f", Q), "  ", pe(pchisq(Q, 1, lower.tail = FALSE)), "\n", sep = "")

  say("統合迴歸（prod：0 = 美妝，1 = 3C）")
  m <- metafor::rma(yi = d$g, sei = d$se, mods = cbind(prod = d$prod), method = "DL")
  cat("N = ", m$k, "  tau2 = ", n4(m$tau2), "  I2 = ", sprintf("%.2f", m$I2), "%  H2 = ", sprintf("%.2f", m$H2), "  R 平方 = ", sprintf("%.2f", m$R2), "%\n", sep = "")
  cat("Wald chi2(1) = ", sprintf("%.2f", m$QM), "  ", pe(m$QMp), "\n", sep = "")
  tab(data.frame(b = m$b[, 1], se = m$se, z = m$zval, p = m$pval, lower = m$ci.lb, upper = m$ci.ub, row.names = c("(Intercept)", "prod")))
  cat("殘差同質性檢定：Q_res = chi2(", m$k - m$p, ") = ", sprintf("%.2f", m$QE), "  ", pe(m$QEp), "\n", sep = "")

  say("發表偏誤")
  # Egger 檢定：以標準誤預測效果值的加權迴歸，和 Stata 的 traditional 相同
  s <- summary(lm(g ~ se, data = d, weights = w)); r <- s$coefficients["se", ]
  cat("Egger 檢定\n")
  tab(data.frame(beta1 = r[[1]], se = r[[2]], t = r[[3]], df = s$df[2], p = r[[4]], row.names = "se"))
  tf <- metafor::trimfill(dl, side = "left", estimator = "L0")
  cat("\n剪補法（linear 估計式，補在左邊）：觀察到 ", dl$k, " 篇，補上 ", tf$k0, " 篇\n", sep = "")
  tab(data.frame(theta = c(dl$b[1], tf$b[1]), lower = c(dl$ci.lb, tf$ci.lb), upper = c(dl$ci.ub, tf$ci.ub), row.names = c("觀察到的研究", "加上補的研究")))

  say("森林圖與漏斗圖")
  # 畫圖並存檔；中文字型依作業系統選擇
  fig <- function(file, height, draw) {
    png(file, width = 1600, height = height, res = 180); on.exit(dev.off())
    os <- Sys.info()[["sysname"]]
    if (os == "Windows") { grDevices::windowsFonts(zh = grDevices::windowsFont("Microsoft JhengHei")); par(family = "zh") }
    if (os == "Darwin") par(family = "PingFang TC")
    draw()
  }
  fig("rm18_R_forest.png", 1200, function() {
    par(mar = c(4, 1, 1, 1)); p <- pint(dl)
    metafor::forest(dl, xlim = c(-2.4, 3), alim = c(-1, 1.5), at = seq(-1, 1.5, .5), ylim = c(-2.5, dl$k + 3), cex = .9,
                    header = c("研究", "g [95% CI]"), xlab = "效果值 g", mlab = "隨機效果模型")
    segments(p[1], -2, p[2], -2, lty = 2, lwd = 2)
    text(-2.4, -2, "95% 預測區間", pos = 4, cex = .9); text(3, -2, sprintf("[%.2f, %.2f]", p[1], p[2]), pos = 2, cex = .9)
  })
  fig("rm18_R_funnel.png", 1100, function() {
    par(mar = c(4, 4, 1, 1)); metafor::funnel(fe, xlab = "效果值 g", ylab = "標準誤")
  })
  cat("已存成 rm18_R_forest.png 與 rm18_R_funnel.png\n")
}
run()
