#include<bits/stdc++.h>
using namespace std;
typedef long long ll;
typedef pair<ll,int> P;
const int N=2e5+10;
const ll INF=0x3f3f3f3f3f3f3f3fll;
int n,m,s,col[N],cnt[N];
ll dis[N];
vector<pair<int,int>> e[N];
vector<int> ord;
priority_queue<P,vector<P>,greater<P>> q;

void dijkstra(){
    fill(dis+1,dis+n+1,INF);
    dis[s]=0;
    q.push({0,s});
    while(!q.empty()){
        auto [d,u]=q.top();
        q.pop();
        if(d!=dis[u])continue;
        ord.push_back(u);
        for(auto [v,w]:e[u]){
            if(dis[v]<=d+w)continue;
            dis[v]=d+w;
            q.push({dis[v],v});
        }
    }
}

int main(){
    scanf("%d%d%d",&n,&m,&s);
    for(int i=1;i<=m;++i){
        int u,v,w;
        scanf("%d%d%d",&u,&v,&w);
        e[u].push_back({v,w});
        e[v].push_back({u,w});
    }
    dijkstra();

    int ans=0;
    for(int u:ord){
        if(u==s)continue;
        int c=-1;
        for(auto [v,w]:e[u]){
            if(dis[v]+w!=dis[u])continue;
            if(c==-1)c=col[v];
            else if(c!=col[v]){
                c=0;
                break;
            }
        }
        // 只有所有最短路前驱同色且颜色非零，才能继承
        col[u]=c>0?c:u;
        ans=max(ans,++cnt[col[u]]);
    }
    printf("%d\n",ans);
    return 0;
}
