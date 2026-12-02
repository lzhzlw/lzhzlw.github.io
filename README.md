# Zhenhai Liu - AcadHomepage

forked from [RayeRen/acad-homepage.github.io](https://github.com/RayeRen/acad-homepage.github.io) and [Xiaoyang0118/xiaoyang0118.github.io](https://github.com/Xiaoyang0118/xiaoyang0118.github.io)

## 如何删除留言

进入 [Cloudflare 控制台](https://dash.cloudflare.com/)，打开 `visitor-map` 的 D1 数据库 Console（Workers & Pages / D1 SQL Database）。仅管理员可以在后台管理留言。

**查看所有留言：**

```sql
SELECT * FROM guestbook_comments
ORDER BY id DESC;
```

**删除指定留言**（假设留言 ID 为 3）：

```sql
DELETE FROM guestbook_comments
WHERE id = 3;
```

**仅隐藏留言，保留数据库记录：**

```sql
UPDATE guestbook_comments
SET approved = 0
WHERE id = 3;
```

**恢复已隐藏的留言：**

```sql
UPDATE guestbook_comments
SET approved = 1
WHERE id = 3;
```

执行前先核对留言 ID，将示例中的 `3` 改为实际 ID。删除不可直接撤销；隐藏可恢复。刷新主页即可查看修改结果。请勿删除 `visits` 表或整个 D1 数据库。

访客地图和留言系统的部署及维护详情：[Visitor map & Guestbook](visitor-worker/README.md)。

## Change your avatar from round to square
**_sass/_sidebar.scss**
```
.author__avatar {
  display: table-cell;
  vertical-align: top;
  width: 75px;
  // set width only, for non-square avatars
  height: 75px;

  @include breakpoint($large) {
    display: block;
    width: auto;
    height: auto;
  }

  img {
    max-width: 175px;
    min-width: 75px;
    border-radius: 0%;//50%;

    @include breakpoint($large) {
      padding: 0px;
      border: 1px solid $border-color;
    }
  }
}
```
Change border-radius from 50% to 0%

## Change the font color of navigation
**_sass/_navigation.scss**
```
.greedy-nav{
  color:#fff
}
```
**_sass/_variables.scss**
Change primary-color from #7a8288 to #fff

**_sass/_forms.scss**
line 89
Change border-color: mix(#fff, $primary-color, 50%) to border-color: mix(#7a8288, $primary-color, 50%)

## Change the background color of navigation
**_sass/_navigation.scss**
line 178
```
.greedy-nav{
  background: #0D4994;//$background-color;
}
```
**_sass/_masthead.scss**
line 8
```
.masthead {
  background-color: #0D4994;//white;
}
```

## Change the body font color
**_sass/_variables.scss**
Change $text-color from $dark-gray to #000

## To make the link open in a new tab
**_includes/masthead.html**
```
<li class="masthead__menu-item">
    <a href="{{ domain }}{{ link.url }}" target="_blank">{{ link.title }}</a>
</li>
```
Adding target="_blank" ensures that the link will open in a new tab or window.
