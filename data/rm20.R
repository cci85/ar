# 主題 20 次級資料的文本分析
# 需要的檔案：rm20.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm20_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm20.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm20_R.txt", split = TRUE); on.exit(sink())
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

  # Cohen's kappa；標準誤與 z 值在「真正的 kappa = 0」之下計算，p 值是單尾，和 Stata 的 kap 相同
  kap <- function(a, b) {
    lv <- sort(unique(c(a, b))); tb <- table(factor(a, lv), factor(b, lv)); n <- sum(tb); p <- tb / n
    r <- rowSums(p); k <- colSums(p); po <- sum(diag(p)); pe <- sum(r * k); kp <- (po - pe) / (1 - pe)
    se <- sqrt(pe + pe^2 - sum(r * k * (r + k))) / ((1 - pe) * sqrt(n)); z <- kp / se
    cat("一致的比例 = ", sprintf("%.2f%%", 100 * po), "  預期一致的比例 = ", sprintf("%.2f%%", 100 * pe), "  kappa = ", sprintf("%.4f", kp),
        "  標準誤 = ", sprintf("%.4f", se), "  z = ", sprintf("%.2f", z), "  ", pe(pnorm(z, lower.tail = FALSE)), "\n", sep = "")
  }

  # 列出迴歸結果：係數、標準誤、t、p 與 95% 信賴區間
  ci <- function(m) {
    s <- summary(m); f <- s$fstatistic
    cat("\n", deparse1(formula(m)), "\n", sep = "")
    cat("N = ", length(residuals(m)), "  F(", f[2], ", ", f[3], ") = ", sprintf("%.2f", f[1]), "  ", pe(pf(f[1], f[2], f[3], lower.tail = FALSE)),
        "  R 平方 = ", n4(s$r.squared), "  調整後 R 平方 = ", n4(s$adj.r.squared), "\n", sep = "")
    r <- cbind(s$coefficients, confint(m)); colnames(r) <- c("b", "se", "t", "p", "lower", "upper"); tab(r)
  }

  say("TF-IDF：200 篇貼文，某篇 50 個詞，兩個詞各出現 3 次")
  cat("失敗（20 篇出現過）  =", sprintf("%.3f", 3 / 50 * log(200 / 20)), "\n")
  cat("推薦（160 篇出現過） =", sprintf("%.3f", 3 / 50 * log(200 / 160)), "\n")

  say("字典法和人工判斷的比較")
  d <- as.data.frame(readxl::read_excel("rm20.xlsx", sheet = "人工驗證")); yn <- c("沒有", "有")
  print(addmargins(table(dict = factor(d$dict, 0:1, yn), human = factor(d$human, 0:1, yn))))
  tp <- sum(d$dict == 1 & d$human == 1); pre <- tp / sum(d$dict == 1); rec <- tp / sum(d$human == 1)
  cat("精確率 =", sprintf("%.3f", pre), "  召回率 =", sprintf("%.3f", rec), "  F1 =", sprintf("%.3f", 2 * pre * rec / (pre + rec)), "\n")
  kap(d$dict, d$human)

  say("描述性統計")
  d <- as.data.frame(readxl::read_excel("rm20.xlsx", sheet = "資料"))
  d$sd <- d$sdwords / d$words * 100
  tab(t(sapply(d[c("buy", "sd", "prod", "spon", "lnfol", "words")], function(v) c(n = length(v), mean = mean(v), sd = stats::sd(v), min = min(v), max = max(v)))))

  say("迴歸：標準誤依網紅分群")
  m <- lm(buy ~ sd + prod + spon + lnfol, data = d)
  X <- model.matrix(m); n <- nrow(X); k <- ncol(X); u <- rowsum(X * residuals(m), d$inf); G <- nrow(u)
  A <- solve(crossprod(X)); V <- A %*% crossprod(u) %*% A * G / (G - 1) * (n - 1) / (n - k)
  b <- coef(m); se <- sqrt(diag(V)); tc <- qt(.975, G - 1)
  f <- drop(b[-1] %*% solve(V[-1, -1]) %*% b[-1]) / (k - 1)
  cat("N = ", n, "  群數 = ", G, "  F(", k - 1, ", ", G - 1, ") = ", sprintf("%.2f", f), "  ", pe(pf(f, k - 1, G - 1, lower.tail = FALSE)), "  R 平方 = ", n4(summary(m)$r.squared), "\n", sep = "")
  tab(cbind(b = b, robust_se = se, t = b / se, p = 2 * pt(-abs(b / se), G - 1), lower = b - tc * se, upper = b + tc * se))

  say("對照：沒有分群的標準誤")
  ci(m)
}
run()
