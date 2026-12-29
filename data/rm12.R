# 主題 12 相關與多元迴歸
# 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm12_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm12.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm12_R.txt", split = TRUE); on.exit(sink())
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

  # 變異數膨脹因素
  vif <- function(x) { v <- diag(solve(cor(x))); tab(cbind(VIF = v, "1/VIF" = 1 / v)); cat("平均 VIF =", sprintf("%.2f", mean(v)), "\n") }

  # 階層迴歸：每一步的 F 檢定與 R 平方增加量
  nest <- function(...) {
    ms <- list(...); prev <- update(ms[[1]], . ~ 1); r0 <- 0
    for (i in seq_along(ms)) {
      a <- anova(prev, ms[[i]]); r <- summary(ms[[i]])$r.squared
      cat("第", i, "步：F(", a$Df[2], ", ", a$Res.Df[2], ") = ", sprintf("%.2f", a$F[2]), "  ", pe(a[["Pr(>F)"]][2]), "  R 平方 = ", n4(r), "  增加量 = ", n4(r - r0), "\n", sep = "")
      prev <- ms[[i]]; r0 <- r
    }
  }

  say("相關係數")
  for (p in combn(c("disc", "li", "au", "pi"), 2, simplify = FALSE)) {
    r <- cor.test(d[[p[1]]], d[[p[2]]])
    cat(p[1], " 與 ", p[2], "：r = ", sprintf("%.4f", r$estimate), "  ", pe(r$p.value), "  n = ", r$parameter + 2, "\n", sep = "")
  }

  say("簡單迴歸")
  m1 <- lm(pi ~ disc, data = d); ci(m1)
  say("多元迴歸")
  m2 <- lm(pi ~ disc + li, data = d); ci(m2)
  cat("\n"); vif(d[c("disc", "li")])
  say("標準化係數 beta")
  print(round(coef(m2)[-1] * sapply(d[c("disc", "li")], sd) / sd(d$pi), 4))
  say("階層迴歸")
  nest(m1, m2)
}
run()
