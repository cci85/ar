# 主題 14 中介效果
# 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm14_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm14.R", encoding = "UTF-8")
# 拔靴法用隨機抽樣，信賴區間和 Stata 會有些微差異

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm14_R.txt", split = TRUE); on.exit(sink())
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

  # 列出迴歸結果：係數、標準誤、t、p 與 95% 信賴區間
  ci <- function(m) {
    s <- summary(m); f <- s$fstatistic
    cat("\n", deparse1(formula(m)), "\n", sep = "")
    cat("N = ", length(residuals(m)), "  F(", f[2], ", ", f[3], ") = ", sprintf("%.2f", f[1]), "  ", pe(pf(f[1], f[2], f[3], lower.tail = FALSE)),
        "  R 平方 = ", n4(s$r.squared), "  調整後 R 平方 = ", n4(s$adj.r.squared), "\n", sep = "")
    r <- cbind(s$coefficients, confint(m)); colnames(r) <- c("b", "se", "t", "p", "lower", "upper"); tab(r)
  }

  say("沒有控制好感度：路徑 a、路徑 b 與直接效果")
  ci(lm(au ~ disc, data = d))
  ci(lm(pi ~ disc + au, data = d))
  say("控制好感度：路徑 a、路徑 b 與直接效果")
  ci(lm(au ~ disc + li, data = d))
  ci(lm(pi ~ disc + au + li, data = d))

  say("間接效果：拔靴法 5,000 次（ind = 沒有控制好感度，indc = 控制好感度）")
  n <- nrow(d); x <- cbind(1, disc = d$disc, li = d$li, au = d$au)
  med <- function(i) {
    b <- function(k, y) .lm.fit(x[i, k], y[i])$coefficients
    c(ind = b(1:2, d$au)[2] * b(c(1, 2, 4), d$pi)[3], indc = b(1:3, d$au)[2] * b(c(1, 2, 4, 3), d$pi)[3])
  }
  set.seed(2026)
  obs <- med(1:n); B <- t(replicate(5000, med(sample.int(n, n, TRUE))))
  q <- apply(B, 2, quantile, c(.025, .975), type = 2)
  se <- apply(B, 2, sd); z <- obs / se
  cat("百分位數法的 95% 信賴區間（報告這一個）\n")
  tab(cbind(effect = obs, bias = colMeans(B) - obs, boot_se = se, lower = q[1, ], upper = q[2, ]))
  cat("\n常態法的 95% 信賴區間（和 Stata 的 bootstrap 表對照用）\n")
  tab(cbind(effect = obs, boot_se = se, z = z, p = 2 * pnorm(-abs(z)), lower = obs - qnorm(.975) * se, upper = obs + qnorm(.975) * se))
}
run()
