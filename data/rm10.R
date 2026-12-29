# 主題 10 資料清理與描述統計
# 需要的檔案：rm_raw.xlsx、rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm10_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm10.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm10_R.txt", split = TRUE); on.exit(sink())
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

  # 每一組的描述統計
  desc <- function(x, g, med = FALSE) {
    f <- function(v) { v <- v[!is.na(v)]; r <- c(n = length(v), mean = mean(v), sd = sd(v)); if (med) r <- c(r, median = median(v), min = min(v), max = max(v)); r }
    tab(rbind(do.call(rbind, tapply(x, g, f)), "全部" = f(x)))
  }
  # Cronbach's alpha（未標準化）
  alpha <- function(n, x) { x <- x[complete.cases(x), ]; k <- ncol(x); cat(n, "  Cronbach's alpha =", n4(k / (k - 1) * (1 - sum(apply(x, 2, var)) / var(rowSums(x)))), "\n") }

  say("主題 10 資料清理")
  d <- as.data.frame(readxl::read_excel("rm_raw.xlsx", sheet = "資料"))
  cat("收回的份數 =", nrow(d), "\n")
  cat("pi2 的次數（NA 是遺漏值）\n"); print(table(d$pi2, useNA = "ifany"))
  it <- c("li1", "li2", "li3", "au1", "au2", "au3", "pi1", "pi2", "pi3")
  step <- rep(0, nrow(d))
  step[which(d$sec < 60)] <- 1
  step[step == 0 & !(d$attn %in% 2)] <- 2
  d$pi2[which(d$pi2 > 7)] <- NA
  step[step == 0 & !complete.cases(d[it])] <- 3
  cat("每一步排除的份數\n"); print(table(factor(step, 0:3, c("保留", "填答太快", "沒有通過注意力檢核", "主要題項未完成"))))
  d <- d[step == 0, ]
  cat("保留的份數 =", nrow(d), "\n")
  print(table(disc = d$disc, prod = d$prod))
  s <- data.frame(li = rowMeans(d[it[1:3]]), au = rowMeans(d[it[4:6]]), pi = rowMeans(d[it[7:9]]))
  tab(t(sapply(s, function(v) c(n = length(v), mean = mean(v), sd = sd(v), min = min(v), max = max(v)))))

  say("主題 10 描述統計")
  # 讀取資料，並重新計算平均分數，避免 Excel 小數位數的影響
  d <- as.data.frame(readxl::read_excel("rm_clean.xlsx", sheet = "資料"))
  d$li <- rowMeans(d[c("li1", "li2", "li3")], na.rm = TRUE)
  d$au <- rowMeans(d[c("au1", "au2", "au3")], na.rm = TRUE)
  d$pi <- rowMeans(d[c("pi1", "pi2", "pi3")], na.rm = TRUE)
  d$fdisc <- factor(d$disc, levels = 0:1, labels = c("無揭露", "有揭露"))
  d$fprod <- factor(d$prod, levels = 0:1, labels = c("美妝", "3C"))
  cat("購買意願\n"); desc(d$pi, d$fdisc, TRUE)
  for (v in c("li", "au", "pi")) { cat("\n", v, "\n", sep = ""); desc(d[[v]], d$fdisc) }
  cat("\n")
  alpha("好感度 li", d[c("li1", "li2", "li3")])
  alpha("真實性 au", d[c("au1", "au2", "au3")])
  alpha("購買意願 pi", d[c("pi1", "pi2", "pi3")])
}
run()
